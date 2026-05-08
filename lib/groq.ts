import { supabase } from './supabase';

const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL;
const SUPABASE_ANON_KEY = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

export async function generateQuizForNote(noteId: string, title: string, subject: string, userId: string) {
  try {
    // Call the Supabase Edge Function (GROQ_API_KEY never leaves the server)
    const response = await fetch(`${SUPABASE_URL}/functions/v1/generate-quiz`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ noteId, title, subject, userId }),
    });

    const result = await response.json();

    if (result.error) {
      return { error: result.error };
    }

    const questions = result.questions;

    if (!questions || questions.length === 0) {
      return { error: 'No questions were generated.' };
    }

    // Save quiz record to Supabase
    const { data: quiz, error: quizError } = await supabase
      .from('quizzes')
      .insert({
        user_id: userId,
        note_id: noteId,
        title: `Quiz: ${title}`,
        max_score: questions.length,
      })
      .select()
      .single();

    if (quizError || !quiz) {
      return { error: 'Supabase Quiz Error: ' + (quizError?.message || 'Unknown') };
    }

    const questionsToInsert = questions.map((q: any) => ({
      quiz_id: quiz.id,
      type: q.type,
      question_text: q.question_text,
      options: q.options || null,
      correct_answer: q.correct_answer,
    }));

    const { error: questionsError } = await supabase
      .from('quiz_questions')
      .insert(questionsToInsert);

    if (questionsError) {
      return { error: 'Supabase Questions Error: ' + questionsError.message };
    }

    return { success: true, quiz };
  } catch (error: any) {
    return { error: 'Critical Quiz Error: ' + (error.message || String(error)) };
  }
}
