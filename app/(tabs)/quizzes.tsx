import React, { useState, useCallback } from 'react';
import { StyleSheet, View, Text, TouchableOpacity, SafeAreaView, FlatList, ActivityIndicator } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { FontAwesome } from '@expo/vector-icons';
import { NeomorphicView } from '../../components/Neomorphic';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../providers/AuthProvider';

export default function QuizzesScreen() {
  const { user } = useAuth();
  const [quizzes, setQuizzes] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useFocusEffect(
    useCallback(() => {
      fetchQuizzes();
    }, [user])
  );

  const fetchQuizzes = async () => {
    if (!user) return;
    setLoading(true);
    // Fetch quizzes and the associated note title
    const { data, error } = await supabase
      .from('quizzes')
      .select('*, notes(title)')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error fetching quizzes:', error);
    } else {
      setQuizzes(data || []);
    }
    setLoading(false);
  };

  const renderQuizItem = ({ item }: { item: any }) => (
    <TouchableOpacity onPress={() => router.push(`/quiz/${item.id}`)}>
      <NeomorphicView style={styles.quizCard}>
        <View style={styles.quizCardContent}>
          <Text style={styles.quizTitle}>{item.title}</Text>
          <Text style={styles.quizPreview} numberOfLines={2}>
            Based on note: {item.notes?.title || 'Unknown Note'}
          </Text>
          <Text style={styles.scoreText}>
            {item.passed !== null 
              ? `Score: ${item.total_score}/${item.max_score}` 
              : `Questions: ${item.max_score} (Not taken)`}
          </Text>
        </View>
        <View style={styles.iconContainer}>
          <FontAwesome name="play" size={14} color="#FFF" style={{ marginLeft: 3 }} />
        </View>
      </NeomorphicView>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        <Text style={styles.headerTitle}>My Quizzes</Text>
        
        {loading ? (
          <ActivityIndicator size="large" color="#FF9B9B" style={{ marginTop: 50 }} />
        ) : quizzes.length === 0 ? (
          <Text style={{ textAlign: 'center', marginTop: 50, color: '#999' }}>
            No quizzes generated yet. Try adding a new Note!
          </Text>
        ) : (
          <FlatList
            data={quizzes}
            keyExtractor={(item) => item.id}
            renderItem={renderQuizItem}
            contentContainerStyle={styles.listContent}
            showsVerticalScrollIndicator={false}
          />
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#FFF0F0',
  },
  container: {
    flex: 1,
    paddingHorizontal: 25,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    textAlign: 'center',
    color: '#000',
    marginTop: 40,
    marginBottom: 30,
    letterSpacing: 1,
  },
  listContent: {
    paddingBottom: 100, // Make room for floating tab bar
  },
  quizCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 15,
    marginBottom: 15,
    borderRadius: 25,
  },
  quizCardContent: {
    flex: 1,
    paddingRight: 15,
  },
  quizTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#000',
    marginBottom: 4,
  },
  quizPreview: {
    fontSize: 10,
    color: '#555',
    lineHeight: 14,
    marginBottom: 4,
  },
  scoreText: {
    fontSize: 10,
    color: '#FF9B9B',
    fontWeight: 'bold',
  },
  iconContainer: {
    width: 35,
    height: 35,
    borderRadius: 17.5,
    backgroundColor: '#FF9B9B',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#D87A7A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.4,
    shadowRadius: 3,
    elevation: 3,
  },
});
