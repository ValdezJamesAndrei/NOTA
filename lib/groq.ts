import { supabase } from './supabase';
import { Alert } from 'react-native';

const GROQ_API_KEY = process.env.EXPO_PUBLIC_GROQ_API_KEY;

export async function generateQuizForNote(noteId: string, title: string, subject: string, userId: string) {
  try {
    const prompt = `
      You are an expert teacher creating a quiz based on the following student note.
      Note Title: ${title}
      Note Content: ${subject}
      
      Generate exactly 5 questions based ONLY on the content above. 
      3 must be 'multiple-choice' and 2 must be 'identification' (short answer).
      
      Return ONLY a JSON object with a "questions" array containing this exact structure:
      {
        "questions": [
          {
            "type": "multiple-choice",
            "question_text": "...",
            "options": ["...", "...", "...", "..."],
            "correct_answer": "..."
          },
          {
            "type": "identification",
            "question_text": "...",
            "correct_answer": "..."
          }
        ]
      }
    `;

    const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${GROQ_API_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        model: "llama-3.1-8b-instant",
        messages: [{ role: "user", content: prompt }],
        response_format: { type: "json_object" }, 
        temperature: 0.3
      })
    });

    const data = await response.json();
    
    if (data.error) {
       return { error: "Groq API Error: " + JSON.stringify(data.error) };
    }

    let contentString = data.choices?.[0]?.message?.content;
    
    if (!contentString) {
        return { error: "Groq Output Error. No content returned: " + JSON.stringify(data) };
    }

    if (contentString.includes('```json')) {
        contentString = contentString.split('```json')[1].split('```')[0].trim();
    } else if (contentString.includes('```')) {
        contentString = contentString.split('```')[1].split('```')[0].trim();
    }

    let questions;
    try {
        questions = JSON.parse(contentString);
        if (questions.questions) questions = questions.questions;
    } catch (e: any) {
        return { error: "JSON Parse Error: " + e.message + "\n\nRaw text: " + contentString };
    }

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
      return { error: "Supabase Quiz Error: " + (quizError?.message || "Unknown") };
    }

    const questionsToInsert = questions.map((q: any) => ({
      quiz_id: quiz.id,
      type: q.type,
      question_text: q.question_text,
      options: q.options || null,
      correct_answer: q.correct_answer
    }));

    const { error: questionsError } = await supabase
      .from('quiz_questions')
      .insert(questionsToInsert);

    if (questionsError) {
      return { error: "Supabase Questions Error: " + questionsError.message };
    }
    
    return { success: true, quiz };
  } catch (error: any) {
    return { error: "Critical Quiz Error: " + (error.message || String(error)) };
  }
}
