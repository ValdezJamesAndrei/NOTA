import React, { useState, useCallback } from 'react';
import { StyleSheet, View, Text, TouchableOpacity, SafeAreaView, KeyboardAvoidingView, Platform, FlatList, Alert, ActivityIndicator } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { NeomorphicInput, NeomorphicButton, NeomorphicView } from '../../components/Neomorphic';
import Colors from '../../constants/Colors';
import { FontAwesome } from '@expo/vector-icons';
import { Audio } from 'expo-av';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../providers/AuthProvider';
import { generateQuizForNote } from '../../lib/groq';

export default function HomeScreen() {
  const { user } = useAuth();
  const [title, setTitle] = useState('');
  const [subject, setSubject] = useState('');
  
  // Audio Recording State
  const [recording, setRecording] = useState<Audio.Recording | undefined>();
  const [isRecording, setIsRecording] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);

  // Database State
  const [notes, setNotes] = useState<any[]>([]);
  const [loadingNotes, setLoadingNotes] = useState(true);
  const [isAddingNote, setIsAddingNote] = useState(false);

  useFocusEffect(
    useCallback(() => {
      fetchNotes();
    }, [user])
  );

  const fetchNotes = async () => {
    if (!user) return;
    setLoadingNotes(true);
    const { data, error } = await supabase
      .from('notes')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error fetching notes:', error);
    } else {
      setNotes(data || []);
    }
    setLoadingNotes(false);
  };

  const handleMicPress = async () => {
    if (!title) {
      Alert.alert("Error", "Please enter a Title before recording.");
      return;
    }

    try {
      if (isRecording) {
        // Stop Recording
        setIsRecording(false);
        if (!recording) return;

        await recording.stopAndUnloadAsync();
        const uri = recording.getURI();
        setRecording(undefined);

        if (uri) {
          transcribeAudio(uri);
        }
      } else {
        // Start Recording
        const permission = await Audio.requestPermissionsAsync();
        if (permission.status !== 'granted') {
          Alert.alert("Permission Denied", "Please grant microphone permissions.");
          return;
        }

        await Audio.setAudioModeAsync({
          allowsRecordingIOS: true,
          playsInSilentModeIOS: true,
        });

        const { recording: newRecording } = await Audio.Recording.createAsync(
          Audio.RecordingOptionsPresets.HIGH_QUALITY
        );
        setRecording(newRecording);
        setIsRecording(true);
      }
    } catch (err) {
      console.error('Failed to handle recording', err);
      setIsRecording(false);
    }
  };

  const transcribeAudio = async (uri: string) => {
    setIsTranscribing(true);
    try {
      const formData = new FormData();
      
      if (Platform.OS === 'web') {
        const response = await fetch(uri);
        const blob = await response.blob();
        formData.append('file', blob, 'audio.webm');
      } else {
        formData.append('file', {
          uri: uri,
          name: 'audio.m4a',
          type: 'audio/m4a',
        } as any);
      }

      const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL;
      const SUPABASE_ANON_KEY = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

      const res = await fetch(`${SUPABASE_URL}/functions/v1/transcribe-audio`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
        },
        body: formData,
      });

      const data = await res.json();
      
      if (data.error) {
        Alert.alert("Transcription Error", data.error);
      } else if (data.text) {
        setSubject((prev) => (prev ? `${prev} ${data.text}` : data.text));
      }
    } catch (error) {
      console.error('Transcription failed:', error);
      Alert.alert("Error", "Failed to transcribe audio.");
    } finally {
      setIsTranscribing(false);
    }
  };

  const handleAddNote = async () => {
    if (!title) {
      Alert.alert("Error", "Please enter a title.");
      return;
    }

    const wordCount = subject.trim().split(/\s+/).length;
    if (wordCount < 100) {
      Alert.alert("Word Count Required", `Subject must be at least 100 words. You currently have ${wordCount} words.`);
      return;
    }

    if (!user) return;

    setIsAddingNote(true);

    const { data: newNote, error } = await supabase.from('notes').insert({
      title,
      subject,
      user_id: user.id
    }).select().single();

    if (error || !newNote) {
      Alert.alert("Error saving note", error?.message || "Unknown error");
      setIsAddingNote(false);
      return;
    } 

    // Generate Quiz synchronously
    const result: any = await generateQuizForNote(newNote.id, title, subject, user.id);

    if (result && result.error) {
      if (Platform.OS === 'web') {
        window.alert("Quiz Generation Failed:\n\n" + result.error);
      } else {
        Alert.alert("Quiz Generation Failed", result.error);
      }
    } else {
      if (Platform.OS === 'web') {
        window.alert("Success! Note saved and AI Quiz generated!");
      } else {
        Alert.alert("Success", "Note saved and AI Quiz generated!");
      }
    }

    setTitle('');
    setSubject('');
    fetchNotes(); // Refresh list
    setIsAddingNote(false);
  };

  const renderNoteItem = ({ item }: { item: any }) => (
    <TouchableOpacity onPress={() => router.push(`/note/${item.id}`)}>
      <NeomorphicView style={styles.noteCard}>
        <View style={styles.noteCardContent}>
          <Text style={styles.noteTitle}>{item.title}</Text>
          <Text style={styles.notePreview} numberOfLines={2}>{item.subject}</Text>
        </View>
        <View style={styles.pinIconContainer}>
          <FontAwesome name="thumb-tack" size={16} color="#FFF" />
        </View>
      </NeomorphicView>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView 
        style={styles.container} 
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <Text style={styles.headerTitle}>NOTA</Text>
        
        {/* Fixed Top Section */}
        <View style={styles.topSection}>
          <View style={styles.titleInputContainer}>
            <NeomorphicInput 
              style={styles.titleInput}
              placeholder="Title here .."
              value={title}
              onChangeText={setTitle}
            />
            <TouchableOpacity 
              style={styles.micButton} 
              onPress={handleMicPress}
              disabled={(!title && !isRecording) || isTranscribing}
            >
              <FontAwesome name="microphone" size={20} color={isRecording ? 'red' : '#000'} />
            </TouchableOpacity>
          </View>

          <View style={styles.subjectContainer}>
            <NeomorphicInput 
              style={styles.subjectInput}
              placeholder={isRecording ? "Listening..." : "Subject here..."}
              value={subject}
              onChangeText={setSubject}
              multiline
              textAlignVertical="top"
              editable={!isRecording && !isTranscribing}
            />
            {isTranscribing && (
              <View style={styles.transcribingOverlay}>
                <ActivityIndicator size="small" color="#FF9B9B" />
                <Text style={styles.transcribingText}>Transcribing...</Text>
              </View>
            )}
          </View>

          <View style={styles.addButtonContainer}>
            <TouchableOpacity 
              style={[styles.addButton, (isRecording || isTranscribing || isAddingNote) && { opacity: 0.5 }]} 
              onPress={handleAddNote} 
              disabled={isRecording || isTranscribing || isAddingNote}
            >
              <Text style={styles.addButtonText}>{isAddingNote ? "Saving..." : "Add Notes"}</Text>
              <View style={styles.plusCircle}>
                <FontAwesome name="plus" size={12} color="#FFF" />
              </View>
            </TouchableOpacity>
          </View>
        </View>

        {/* Scrollable Notes Section */}
        <View style={styles.notesListContainer}>
          <View style={styles.myNotesHeader}>
            <Text style={styles.myNotesText}>My Notes:</Text>
            <View style={styles.dottedLine} />
          </View>

          {loadingNotes ? (
            <ActivityIndicator size="small" color="#FF9B9B" style={{ marginTop: 20 }} />
          ) : notes.length === 0 ? (
            <Text style={{ textAlign: 'center', marginTop: 20, color: '#999' }}>No notes yet. Record one above!</Text>
          ) : (
            <FlatList
              data={notes}
              keyExtractor={(item) => item.id}
              renderItem={renderNoteItem}
              contentContainerStyle={styles.listContent}
              showsVerticalScrollIndicator={false}
            />
          )}
        </View>
      </KeyboardAvoidingView>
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
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    textAlign: 'center',
    marginTop: 20,
    marginBottom: 20,
    letterSpacing: 1,
  },
  topSection: {
    paddingHorizontal: 25,
    zIndex: 10,
  },
  titleInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 15,
  },
  titleInput: {
    flex: 1,
    paddingRight: 50,
  },
  micButton: {
    position: 'absolute',
    right: 20,
  },
  subjectContainer: {
    position: 'relative',
  },
  subjectInput: {
    height: 150,
    borderRadius: 20,
    paddingTop: 20,
  },
  transcribingOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(255, 240, 240, 0.7)',
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  transcribingText: {
    marginTop: 10,
    color: '#FF9B9B',
    fontWeight: 'bold',
  },
  addButtonContainer: {
    alignItems: 'center',
    marginTop: -25, // Overlap the subject input
    marginBottom: 20,
    zIndex: 11,
  },
  addButton: {
    backgroundColor: '#FF9B9B',
    borderRadius: 20,
    paddingVertical: 8,
    paddingHorizontal: 20,
    flexDirection: 'row',
    alignItems: 'center',
    shadowColor: '#D87A7A',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.5,
    shadowRadius: 5,
    elevation: 5,
  },
  addButtonText: {
    color: '#000',
    fontWeight: 'bold',
    fontSize: 12,
    marginRight: 8,
  },
  plusCircle: {
    backgroundColor: '#000',
    borderRadius: 10,
    width: 20,
    height: 20,
    justifyContent: 'center',
    alignItems: 'center',
    opacity: 0.7,
  },
  notesListContainer: {
    flex: 1,
    paddingHorizontal: 25,
  },
  myNotesHeader: {
    marginBottom: 15,
    flexDirection: 'row',
    alignItems: 'center',
  },
  myNotesText: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#000',
    fontStyle: 'italic',
  },
  dottedLine: {
    borderBottomWidth: 1.5,
    borderBottomColor: '#4A90E2',
    borderStyle: 'dashed',
    width: 40,
    marginLeft: 5,
  },
  listContent: {
    paddingBottom: 100, // Make room for floating tab bar
  },
  noteCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 15,
    marginBottom: 15,
    borderRadius: 25,
  },
  noteCardContent: {
    flex: 1,
    paddingRight: 15,
  },
  noteTitle: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#000',
    marginBottom: 4,
  },
  notePreview: {
    fontSize: 10,
    color: '#555',
    lineHeight: 14,
  },
  pinIconContainer: {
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
