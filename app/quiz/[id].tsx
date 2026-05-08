import React, { useState, useEffect } from 'react';
import { StyleSheet, View, Text, TouchableOpacity, SafeAreaView, ScrollView, ActivityIndicator, Alert } from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import { FontAwesome } from '@expo/vector-icons';
import { NeomorphicView, NeomorphicInput } from '../../components/Neomorphic';
import { supabase } from '../../lib/supabase';

export default function QuizScreen() {
  const { id } = useLocalSearchParams();
  const [quiz, setQuiz] = useState<any>(null);
  const [questions, setQuestions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});

  useEffect(() => {
    fetchQuizData();
  }, [id]);

  const fetchQuizData = async () => {
    if (!id) return;
    setLoading(true);
    
    // Fetch quiz info
    const { data: quizData, error: quizError } = await supabase
      .from('quizzes')
      .select('*')
      .eq('id', id)
      .single();

    // Fetch questions
    const { data: questionsData, error: qError } = await supabase
      .from('quiz_questions')
      .select('*')
      .eq('quiz_id', id);

    if (quizError || qError) {
      console.error('Error fetching quiz:', quizError || qError);
      Alert.alert("Error", "Could not load quiz.");
    } else {
      setQuiz(quizData);
      setQuestions(questionsData || []);
    }
    setLoading(false);
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <ActivityIndicator size="large" color="#FF9B9B" style={{ marginTop: 50 }} />
      </SafeAreaView>
    );
  }

  if (!quiz || questions.length === 0) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <Text style={{ textAlign: 'center', marginTop: 50 }}>Quiz not found or has no questions.</Text>
      </SafeAreaView>
    );
  }

  const question = questions[currentQuestionIndex];
  const progress = ((currentQuestionIndex + 1) / questions.length) * 100;

  const handleSelectOption = (option: string) => {
    setAnswers({ ...answers, [question.id]: option });
  };

  const handleTextAnswer = (text: string) => {
    setAnswers({ ...answers, [question.id]: text });
  };

  const handleNext = async () => {
    if (currentQuestionIndex < questions.length - 1) {
      setCurrentQuestionIndex(currentQuestionIndex + 1);
    } else {
      // Calculate Score
      let score = 0;
      questions.forEach(q => {
        const userAnswer = answers[q.id] || "";
        if (q.type === 'multiple-choice') {
          if (userAnswer === q.correct_answer) score++;
        } else {
          // simple fuzzy match for identification
          if (userAnswer.toLowerCase().trim() === q.correct_answer.toLowerCase().trim()) score++;
        }
      });

      // Update quiz record
      await supabase.from('quizzes').update({
        total_score: score,
        passed: score >= (questions.length / 2)
      }).eq('id', quiz.id);

      // Go to results screen
      router.replace({
        pathname: '/quiz/results',
        params: { id: quiz.id, score, total: questions.length, answers: JSON.stringify(answers) }
      });
    }
  };

  const handlePrevious = () => {
    if (currentQuestionIndex > 0) {
      setCurrentQuestionIndex(currentQuestionIndex - 1);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
          <View style={styles.backIconContainer}>
            <FontAwesome name="arrow-left" size={16} color="#FFF" />
          </View>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{quiz.title}</Text>
      </View>

      <Text style={styles.notaHeader}>NOTA</Text>
      
      {/* Progress Bar */}
      <View style={styles.progressBarContainer}>
        <View style={[styles.progressBarFill, { width: `${progress}%` }]} />
      </View>

      <ScrollView contentContainerStyle={styles.contentContainer}>
        <Text style={styles.questionCounter}>Question {currentQuestionIndex + 1} of {questions.length}</Text>
        
        <Text style={styles.questionText}>{question.question_text}</Text>

        {question.type === 'multiple-choice' && (
          <View style={styles.optionsContainer}>
            {question.options?.map((option: string, index: number) => {
              const isSelected = answers[question.id] === option;
              return (
                <TouchableOpacity 
                  key={index} 
                  style={styles.optionButton}
                  onPress={() => handleSelectOption(option)}
                >
                  <View style={[styles.optionCircle, isSelected && styles.optionCircleSelected]} />
                  <Text style={styles.optionText}>{option}</Text>
                </TouchableOpacity>
              )
            })}
          </View>
        )}

        {question.type === 'identification' && (
          <View style={styles.identificationContainer}>
            <NeomorphicInput
              style={styles.answerInput}
              placeholder="Answer here"
              value={answers[question.id] || ''}
              onChangeText={handleTextAnswer}
              multiline
              textAlignVertical="top"
            />
          </View>
        )}
      </ScrollView>

      <View style={styles.footer}>
        <TouchableOpacity 
          style={[styles.navButton, currentQuestionIndex === 0 && styles.navButtonDisabled]} 
          onPress={handlePrevious}
          disabled={currentQuestionIndex === 0}
        >
          <Text style={styles.navButtonText}>Previous</Text>
        </TouchableOpacity>
        
        <TouchableOpacity style={styles.navButton} onPress={handleNext}>
          <Text style={styles.navButtonText}>{currentQuestionIndex === questions.length - 1 ? 'Finish' : 'Next'}</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#FFF0F0',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 20,
  },
  backButton: {
    marginRight: 15,
  },
  backIconContainer: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: '#FF9B9B',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#D87A7A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.4,
    shadowRadius: 3,
    elevation: 3,
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#000',
    flex: 1,
  },
  notaHeader: {
    fontSize: 18,
    fontWeight: 'bold',
    textAlign: 'center',
    color: '#000',
    marginTop: 10,
    marginBottom: 15,
  },
  progressBarContainer: {
    height: 6,
    backgroundColor: '#EADCDC',
    marginHorizontal: 30,
    borderRadius: 3,
    marginBottom: 30,
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: '#A8E6CF', // Green progress color
    borderRadius: 3,
  },
  contentContainer: {
    paddingHorizontal: 35,
    paddingBottom: 40,
  },
  questionCounter: {
    fontSize: 12,
    color: '#FF9B9B',
    marginBottom: 15,
  },
  questionText: {
    fontSize: 16,
    color: '#000',
    fontWeight: '500',
    marginBottom: 30,
    lineHeight: 24,
  },
  optionsContainer: {
    width: '100%',
  },
  optionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F7E7E7', // Soft pink background for options
    padding: 15,
    borderRadius: 20,
    marginBottom: 15,
  },
  optionCircle: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#999',
    marginRight: 15,
  },
  optionCircleSelected: {
    backgroundColor: '#FF9B9B',
  },
  optionText: {
    fontSize: 14,
    color: '#000',
    fontWeight: 'bold',
    flex: 1,
  },
  identificationContainer: {
    width: '100%',
  },
  answerInput: {
    height: 120,
    borderRadius: 20,
    paddingTop: 15,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 35,
    paddingBottom: 30,
    paddingTop: 10,
  },
  navButton: {
    backgroundColor: '#FF9B9B',
    paddingVertical: 12,
    paddingHorizontal: 30,
    borderRadius: 25,
    shadowColor: '#D87A7A',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 5,
    elevation: 5,
  },
  navButtonDisabled: {
    backgroundColor: '#EADCDC',
    shadowOpacity: 0,
    elevation: 0,
  },
  navButtonText: {
    color: '#000',
    fontWeight: 'bold',
    fontSize: 14,
  },
});
