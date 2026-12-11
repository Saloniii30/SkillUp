import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { PGlite } from '@electric-sql/pglite';

test('database grades privately, enforces ownership, and saves retries once', async () => {
  const db = new PGlite();
  try {
    await db.exec(`
      create role anon;
      create role authenticated;
      create role service_role bypassrls;
      create schema auth;
      create table auth.users (id uuid primary key, raw_user_meta_data jsonb);
      create function auth.uid() returns uuid language sql stable as
        $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
      grant usage on schema public, auth to authenticated, anon, service_role;
      grant execute on function auth.uid() to authenticated;
    `);
    const base = await readFile(
      'supabase/migrations/202608290001_skillup_schema.sql',
      'utf8',
    );
    // gen_random_uuid is built into PostgreSQL; this WASM runtime lacks pgcrypto.
    await db.exec(base.replace('create extension if not exists pgcrypto;', ''));
    await db.exec(
      await readFile('supabase/migrations/202609040001_generated_quizzes.sql', 'utf8'),
    );
    const owner = '11111111-1111-4111-8111-111111111111';
    const other = '22222222-2222-4222-8222-222222222222';
    await db.query('insert into auth.users(id) values ($1), ($2)', [owner, other]);
    const questions = Array.from({ length: 5 }, (_, index) => ({
      topic: index < 3 ? 'Functions' : 'Data Types',
      difficulty: 1,
      question: `Question ${index}`,
      options: ['A', 'B', 'C', 'D'],
      correctOption: 0,
      explanation: 'A is correct.',
    }));
    const inserted = await db.query(
      `
      insert into generated_quizzes(user_id, course_id, mode, questions)
      values ($1, 'python', 'normal', $2) returning id
    `,
      [owner, JSON.stringify(questions)],
    );
    const id = inserted.rows[0].id;

    await db.exec('set role authenticated;');
    await assert.rejects(
      db.query('select questions from generated_quizzes'),
      /permission denied/,
    );
    await assert.rejects(
      db.query('select grade_generated_quiz($1, $2, $3)', [owner, id, '[0,0,0,0,0]']),
      /permission denied/,
    );
    await assert.rejects(
      db.query("select update_topic_mastery('python', '[]')"),
      /permission denied/,
    );
    await assert.rejects(
      db.query(
        "insert into quiz_attempts(user_id, course_id, score) values ($1, 'python', 100)",
        [owner],
      ),
      /permission denied/,
    );
    await db.exec('reset role; set role service_role;');

    await assert.rejects(
      db.query('select grade_generated_quiz($1, $2, $3)', [other, id, '[0,0,0,0,0]']),
      /Quiz not found/,
    );
    for (const answers of [
      '[]',
      '[0,0,0,0]',
      '[0,0,0,0,4]',
      '[0,0,0,0,null]',
      '[0,0,0,0,0.5]',
    ]) {
      await assert.rejects(
        db.query('select grade_generated_quiz($1, $2, $3)', [owner, id, answers]),
      );
    }
    assert.equal(
      (await db.query('select count(*)::int as n from quiz_attempts')).rows[0].n,
      0,
    );
    const first = (
      await db.query('select grade_generated_quiz($1, $2, $3) as result', [
        owner,
        id,
        '[0,1,0,1,0]',
      ])
    ).rows[0].result;
    assert.equal(first.score, 60);
    assert.equal(first.answers.length, 5);
    const second = (
      await db.query('select grade_generated_quiz($1, $2, $3) as result', [
        owner,
        id,
        '[0,0,0,0,0]',
      ])
    ).rows[0].result;
    assert.deepEqual(second, first);
    assert.equal(
      (await db.query('select count(*)::int as n from quiz_attempts')).rows[0].n,
      1,
    );
    assert.equal(
      (
        await db.query(
          "select count(*)::int as n from learning_activity where activity_type = 'quiz'",
        )
      ).rows[0].n,
      1,
    );
    const totals = (
      await db.query(
        'select sum(total_answers)::int as total, sum(correct_answers)::int as correct from quiz_topic_mastery',
      )
    ).rows[0];
    assert.deepEqual(totals, { total: 5, correct: 3 });

    assert.equal(
      (await db.query("select consume_ai_quota($1, 'quiz', 1) as allowed", [owner]))
        .rows[0].allowed,
      true,
    );
    assert.equal(
      (await db.query("select consume_ai_quota($1, 'quiz', 1) as allowed", [owner]))
        .rows[0].allowed,
      false,
    );

    await db.exec('reset role; set role authenticated;');
    await db.query("select set_config('request.jwt.claim.sub', $1, false)", [other]);
    assert.equal((await db.query('select * from quiz_topic_mastery')).rows.length, 0);
    assert.equal((await db.query('select * from quiz_attempts')).rows.length, 0);
    await db.query("select set_config('request.jwt.claim.sub', $1, false)", [owner]);
    assert.equal((await db.query('select * from quiz_topic_mastery')).rows.length, 2);
    assert.equal((await db.query('select * from quiz_attempts')).rows.length, 1);
  } finally {
    await db.close();
  }
});
