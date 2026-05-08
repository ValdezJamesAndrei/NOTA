import React, { useEffect, useState } from 'react';
import { StyleSheet, View, Text, ScrollView, TouchableOpacity, SafeAreaView, ActivityIndicator, Alert, TextInput, Platform } from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import { FontAwesome } from '@expo/vector-icons';
import { NeomorphicView, NeomorphicInput } from '../../components/Neomorphic';
import { supabase } from '../../lib/supabase';

export default function NoteDetailsScreen() {
  const { id } = useLocalSearchParams();
  const [note, setNote] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  // Edit Mode States
  const [isEditing, setIsEditing] = useState(false);
  const [editTitle, setEditTitle] = useState('');
  const [editSubject, setEditSubject] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetchNote();
  }, [id]);

  const fetchNote = async () => {
    if (!id) return;
    setLoading(true);
    const { data, error } = await supabase
      .from('notes')
      .select('*')
      .eq('id', id)
      .single();

    if (error) {
      console.error('Error fetching note details:', error);
      Alert.alert("Error", "Could not load note details.");
    } else {
      setNote(data);
      setEditTitle(data.title);
      setEditSubject(data.subject);
    }
    setLoading(false);
  };

  const handleSave = async () => {
    if (!editTitle) {
      Alert.alert("Error", "Title cannot be empty.");
      return;
    }

    const wordCount = editSubject.trim().split(/\s+/).length;
    if (wordCount < 100) {
      Alert.alert("Word Count Required", `Subject must be at least 100 words. You currently have ${wordCount} words.`);
      return;
    }

    setSaving(true);
    const { error } = await supabase
      .from('notes')
      .update({ title: editTitle, subject: editSubject })
      .eq('id', id);

    if (error) {
      Alert.alert("Error", error.message);
    } else {
      setNote({ ...note, title: editTitle, subject: editSubject });
      setIsEditing(false);
      Alert.alert("Success", "Note updated.");
    }
    setSaving(false);
  };

  const handleDelete = async () => {
    if (Platform.OS === 'web') {
      const confirmDelete = window.confirm("Are you sure you want to delete this note? This action cannot be undone.");
      if (confirmDelete) {
        const { error } = await supabase.from('notes').delete().eq('id', id);
        if (error) {
          alert("Error: " + error.message);
        } else {
          router.replace('/(tabs)');
        }
      }
      return;
    }

    Alert.alert(
      "Delete Note",
      "Are you sure you want to delete this note? This action cannot be undone.",
      [
        { text: "Cancel", style: "cancel" },
        { 
          text: "Delete", 
          style: "destructive",
          onPress: async () => {
            const { error } = await supabase.from('notes').delete().eq('id', id);
            if (error) {
              Alert.alert("Error", error.message);
            } else {
              router.replace('/(tabs)');
            }
          }
        }
      ]
    );
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <ActivityIndicator size="large" color="#FF9B9B" style={{ marginTop: 50 }} />
      </SafeAreaView>
    );
  }

  if (!note) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.header}>
          <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
            <View style={styles.backIconContainer}>
              <FontAwesome name="arrow-left" size={16} color="#FFF" />
            </View>
          </TouchableOpacity>
        </View>
        <Text style={styles.errorText}>Note not found</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.header}>
        <TouchableOpacity 
          style={styles.backButton} 
          onPress={() => {
            if (isEditing) setIsEditing(false);
            else router.back();
          }}
        >
          <View style={styles.backIconContainer}>
            <FontAwesome name={isEditing ? "times" : "arrow-left"} size={16} color="#FFF" />
          </View>
        </TouchableOpacity>
        
        <Text style={styles.headerTitle}>{isEditing ? "Edit Note" : note.title}</Text>

        <View style={styles.actionButtons}>
          {!isEditing ? (
            <>
              <TouchableOpacity style={styles.actionButton} onPress={() => setIsEditing(true)}>
                <FontAwesome name="pencil" size={18} color="#4A90E2" />
              </TouchableOpacity>
              <TouchableOpacity style={styles.actionButton} onPress={handleDelete}>
                <FontAwesome name="trash" size={18} color="#FF6B6B" />
              </TouchableOpacity>
            </>
          ) : (
            <TouchableOpacity 
              style={[styles.saveButton, saving && { opacity: 0.5 }]} 
              onPress={handleSave}
              disabled={saving}
            >
              <Text style={styles.saveButtonText}>{saving ? "Saving..." : "Save"}</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.contentContainer} showsVerticalScrollIndicator={false}>
        <NeomorphicView style={styles.noteContentCard}>
          {isEditing ? (
            <>
              <TextInput 
                style={styles.editTitleInput}
                value={editTitle}
                onChangeText={setEditTitle}
                placeholder="Note Title"
              />
              <View style={styles.divider} />
              <TextInput 
                style={styles.editSubjectInput}
                value={editSubject}
                onChangeText={setEditSubject}
                placeholder="Note Content (Min 100 words)"
                multiline
                textAlignVertical="top"
              />
            </>
          ) : (
            <>
              <Text style={styles.noteTitle}>{note.title}</Text>
              <View style={styles.divider} />
              <Text style={styles.noteText}>{note.subject}</Text>
            </>
          )}
        </NeomorphicView>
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
    justifyContent: 'space-between',
    paddingHorizontal: 25,
    marginTop: 20,
    marginBottom: 20,
  },
  backButton: {
    padding: 5,
  },
  backIconContainer: {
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
  headerTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    flex: 1,
    textAlign: 'center',
    color: '#000',
  },
  actionButtons: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  actionButton: {
    padding: 10,
    marginLeft: 10,
  },
  saveButton: {
    backgroundColor: '#4A90E2',
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: 15,
  },
  saveButtonText: {
    color: '#FFF',
    fontWeight: 'bold',
    fontSize: 12,
  },
  errorText: {
    textAlign: 'center',
    marginTop: 50,
    fontSize: 16,
    color: '#555',
  },
  contentContainer: {
    paddingHorizontal: 25,
    paddingBottom: 40,
  },
  noteContentCard: {
    padding: 20,
    borderRadius: 20,
    minHeight: 400,
  },
  noteTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#000',
    marginBottom: 15,
  },
  divider: {
    height: 1,
    backgroundColor: '#E0D0D0',
    marginBottom: 15,
  },
  noteText: {
    fontSize: 14,
    color: '#333',
    lineHeight: 22,
  },
  editTitleInput: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#000',
    marginBottom: 15,
    padding: 0,
  },
  editSubjectInput: {
    fontSize: 14,
    color: '#333',
    lineHeight: 22,
    flex: 1,
    minHeight: 300,
  },
});
