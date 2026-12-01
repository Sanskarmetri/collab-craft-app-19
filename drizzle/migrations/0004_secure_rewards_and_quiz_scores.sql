REVOKE DELETE ON public.user_achievements FROM authenticated, PUBLIC;
DROP POLICY IF EXISTS "Users can delete their own achievements" ON public.user_achievements;

REVOKE INSERT, UPDATE, DELETE ON public.quizzes FROM authenticated, PUBLIC;
DROP POLICY IF EXISTS "Users manage own quizzes" ON public.quizzes;
DROP POLICY IF EXISTS "Users can update their own quizzes" ON public.quizzes;
DROP POLICY IF EXISTS "Users can delete their own quizzes" ON public.quizzes;
DROP POLICY IF EXISTS "Users can view their own quizzes" ON public.quizzes;
CREATE POLICY "Users can view their own quizzes"
  ON public.quizzes FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

DO $$
BEGIN
  IF has_table_privilege('authenticated', 'public.user_achievements', 'DELETE') THEN
    RAISE EXCEPTION 'authenticated must not be able to delete achievement records';
  END IF;
  IF has_table_privilege('authenticated', 'public.quizzes', 'INSERT') THEN
    RAISE EXCEPTION 'authenticated must not be able to create quiz score records';
  END IF;
  IF has_table_privilege('authenticated', 'public.quizzes', 'UPDATE') THEN
    RAISE EXCEPTION 'authenticated must not be able to edit quiz score records';
  END IF;
  IF has_table_privilege('authenticated', 'public.quizzes', 'DELETE') THEN
    RAISE EXCEPTION 'authenticated must not be able to delete quiz score records';
  END IF;
END $$;