import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

Deno.serve(async (req) => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const { noteId, title, subject, userId } = await req.json();

    if (!noteId || !title || !subject || !userId) {
      return new Response(
        JSON.stringify({ error: 'Missing required fields: noteId, title, subject, userId' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const GROQ_API_KEY = Deno.env.get('GROQ_API_KEY');

    if (!GROQ_API_KEY) {
      return new Response(
        JSON.stringify({ error: 'GROQ_API_KEY secret not configured.' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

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

    const groqResponse = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${GROQ_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'llama-3.1-8b-instant',
        messages: [{ role: 'user', content: prompt }],
        response_format: { type: 'json_object' },
        temperature: 0.3,
      }),
    });

    const data = await groqResponse.json();

    if (data.error) {
      return new Response(
        JSON.stringify({ error: 'Groq API Error: ' + JSON.stringify(data.error) }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    let contentString = data.choices?.[0]?.message?.content;

    if (!contentString) {
      return new Response(
        JSON.stringify({ error: 'No content returned from Groq.' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (contentString.includes('```json')) {
      contentString = contentString.split('```json')[1].split('```')[0].trim();
    } else if (contentString.includes('```')) {
      contentString = contentString.split('```')[1].split('```')[0].trim();
    }

    let questions;
    try {
      const parsed = JSON.parse(contentString);
      questions = parsed.questions ?? parsed;
    } catch (e: any) {
      return new Response(
        JSON.stringify({ error: 'JSON Parse Error: ' + e.message }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    return new Response(
      JSON.stringify({ success: true, questions }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (err: any) {
    return new Response(
      JSON.stringify({ error: 'Unexpected error: ' + (err.message || String(err)) }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
