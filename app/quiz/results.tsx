import React, { useState, useEffect } from 'react';
import { StyleSheet, View, Text, SafeAreaView, ScrollView, TouchableOpacity, ActivityIndicator } from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import { FontAwesome } from '@expo/vector-icons';
import { NeomorphicView } from '../../components/Neomorphic';
import { supabase } from '../../lib/supabase';

export default function QuizResultsScreen() {
  const { id, score, total, answers } = useLocalSearchParams();
  const [questions, setQuestions] = useState<any[]>([]);
  const [loadingQuestions, setLoadingQuestions] = useState(true);
  
  const scoreNum = parseInt(score as string) || 0;
  const totalNum = parseInt(total as string) || 1;
  const percentage = (scoreNum / totalNum) * 100;
  const passed = percentage >= 50;

  const parsedAnswers = answers ? JSON.parse(answers as string) : {};

  useEffect(() => {
    if (id) {
      fetchQuestions();
    }
  }, [id]);

  const fetchQuestions = async () => {
    setLoadingQuestions(true);
    const { data } = await supabase
      .from('quiz_questions')
      .select('*')
      .eq('quiz_id', id);
    if (data) setQuestions(data);
    setLoadingQuestions(false);
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={() => router.replace('/(tabs)/quizzes')}>
          <View style={styles.backIconContainer}>
            <FontAwesome name="arrow-left" size={16} color="#FFF" />
          </View>
        </TouchableOpacity>
        <Text style={styles.headerTitle}></Text>
      </View>

      <Text style={styles.notaHeader}>NOTA</Text>
      
      {/* Full Progress Bar */}
      <View style={styles.progressBarContainer}>
        <View style={styles.progressBarFill} />
      </View>

      <ScrollView contentContainerStyle={styles.contentContainer}>
        
        <NeomorphicView style={styles.scoreCard}>
          <Text style={styles.scoreTitle}>Total Score</Text>
          <Text style={styles.scoreValue}>{scoreNum}/{totalNum}</Text>
          <Text style={[styles.scoreStatus, { color: passed ? '#A8E6CF' : '#FF6B6B' }]}>
            {passed ? "Passed the quiz!" : "Keep practicing!"}
          </Text>
        </NeomorphicView>

        <Text style={styles.resultsLabel}>Test results:</Text>
        
        <NeomorphicView style={styles.resultsCard}>
          <Text style={styles.resultsText}>
            {passed 
              ? "Great job! You have demonstrated a good understanding of this note. Keep up the excellent work!" 
              : "Don't worry! Review your note again and try retaking the quiz to improve your score."}
          </Text>
        </NeomorphicView>

        <Text style={[styles.resultsLabel, { marginTop: 30 }]}>Quiz Review:</Text>
        
        {loadingQuestions ? (
          <ActivityIndicator size="small" color="#FF9B9B" style={{ marginVertical: 20 }} />
        ) : (
          questions.map((q, index) => {
            const userAnswer = parsedAnswers[q.id] || "";
            let isCorrect = false;
            
            if (q.type === 'multiple-choice') {
              isCorrect = userAnswer === q.correct_answer;
            } else {
              isCorrect = userAnswer.toLowerCase().trim() === q.correct_answer.toLowerCase().trim();
            }

            return (
              <NeomorphicView key={q.id} style={styles.reviewCard}>
                <Text style={styles.reviewQuestionText}>{index + 1}. {q.question_text}</Text>
                
                <View style={styles.answerRow}>
                  <Text style={styles.answerLabel}>Your Answer: </Text>
                  <Text style={[styles.answerValue, { color: isCorrect ? '#4CAF50' : '#FF6B6B' }]}>
                    {userAnswer || "No answer provided"}
                  </Text>
                  <FontAwesome 
                    name={isCorrect ? "check-circle" : "times-circle"} 
                    size={14} 
                    color={isCorrect ? '#4CAF50' : '#FF6B6B'} 
                    style={{ marginLeft: 5 }}
                  />
                </View>

                {!isCorrect && (
                  <View style={styles.answerRow}>
                    <Text style={styles.answerLabel}>Correct Answer: </Text>
                    <Text style={styles.correctAnswerValue}>{q.correct_answer}</Text>
                  </View>
                )}
              </NeomorphicView>
            );
          })
        )}

        <View style={styles.actionButtonsContainer}>
          <TouchableOpacity 
            style={styles.actionButton} 
            onPress={() => router.replace(`/quiz/${id}`)}
          >
            <Text style={styles.actionButtonText}>Retake Quiz</Text>
          </TouchableOpacity>

          <TouchableOpacity 
            style={[styles.actionButton, styles.secondaryButton]} 
            onPress={() => router.replace('/(tabs)/quizzes')}
          >
            <Text style={styles.secondaryButtonText}>Back to Quizzes</Text>
          </TouchableOpacity>
        </View>

      </ScrollView>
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
    marginBottom: 40,
    overflow: 'hidden',
  },
  progressBarFill: {
    width: '100%',
    height: '100%',
    backgroundColor: '#A8E6CF', // Green progress color
    borderRadius: 3,
  },
  contentContainer: {
    paddingHorizontal: 35,
    paddingBottom: 40,
  },
  scoreCard: {
    alignItems: 'center',
    paddingVertical: 30,
    paddingHorizontal: 20,
    borderRadius: 20,
    marginBottom: 40,
  },
  scoreTitle: {
    fontSize: 14,
    color: '#000',
    fontWeight: 'bold',
    marginBottom: 15,
  },
  scoreValue: {
    fontSize: 42,
    fontWeight: 'bold',
    color: '#000',
    marginBottom: 10,
  },
  scoreStatus: {
    fontSize: 12,
    color: '#000',
    fontWeight: 'bold',
  },
  resultsLabel: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#000',
    marginBottom: 15,
  },
  resultsCard: {
    padding: 20,
    borderRadius: 20,
    minHeight: 200,
  },
  resultsText: {
    fontSize: 12,
    color: '#333',
    lineHeight: 20,
  },
  actionButtonsContainer: {
    marginTop: 30,
    width: '100%',
    gap: 15,
  },
  actionButton: {
    backgroundColor: '#FF9B9B',
    paddingVertical: 18,
    borderRadius: 25,
    alignItems: 'center',
    shadowColor: '#D87A7A',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 5,
    elevation: 5,
  },
  actionButtonText: {
    color: '#000',
    fontWeight: 'bold',
    fontSize: 14,
  },
  secondaryButton: {
    backgroundColor: '#EADCDC',
    shadowColor: '#CCC',
  },
  secondaryButtonText: {
    color: '#333',
    fontWeight: 'bold',
    fontSize: 14,
  },
  reviewCard: {
    padding: 15,
    borderRadius: 15,
    marginBottom: 15,
  },
  reviewQuestionText: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#000',
    marginBottom: 10,
    lineHeight: 20,
  },
  answerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 5,
  },
  answerLabel: {
    fontSize: 12,
    color: '#555',
    fontWeight: '500',
  },
  answerValue: {
    fontSize: 12,
    fontWeight: 'bold',
  },
  correctAnswerValue: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#333',
  },
});
