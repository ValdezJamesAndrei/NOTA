import React, { useState } from 'react';
import { View, Text, StyleSheet, SafeAreaView, TouchableOpacity, Alert, Image, ActivityIndicator, Platform } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { decode } from 'base64-arraybuffer';
import { useAuth } from '../../providers/AuthProvider';
import { supabase } from '../../lib/supabase';
import { NeomorphicButton, NeomorphicView, NeomorphicInput } from '../../components/Neomorphic';
import { FontAwesome } from '@expo/vector-icons';

export default function ProfileScreen() {
  const { user } = useAuth();
  
  const [isEditing, setIsEditing] = useState(false);
  const [loading, setLoading] = useState(false);
  const [username, setUsername] = useState(user?.user_metadata?.username || '');
  const [avatarUrl, setAvatarUrl] = useState(user?.user_metadata?.avatar_url || '');

  const handleLogout = async () => {
    const { error } = await supabase.auth.signOut();
    if (error) {
      Alert.alert('Logout Error', error.message);
    }
  };

  const pickImage = async () => {
    if (!isEditing) return;

    let result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.5,
      base64: true,
    });

    if (!result.canceled && result.assets && result.assets.length > 0) {
      setLoading(true);
      try {
        const asset = result.assets[0];
        const fileExt = asset.uri.split('.').pop()?.split('?')[0] || 'jpg';
        const filePath = `${user?.id}-${Date.now()}.${fileExt}`;
        
        let fileData: any;
        
        // Strip data prefix if it exists in base64 string
        let cleanBase64 = asset.base64 || '';
        if (cleanBase64.includes('base64,')) {
           cleanBase64 = cleanBase64.split('base64,')[1];
        }

        fileData = decode(cleanBase64);

        const { error } = await supabase.storage
          .from('avatars')
          .upload(filePath, fileData, {
            contentType: asset.mimeType || `image/${fileExt}`
          });
          
        if (error) throw error;
        
        const { data: { publicUrl } } = supabase.storage.from('avatars').getPublicUrl(filePath);
        setAvatarUrl(publicUrl);
        
      } catch (error: any) {
        if (Platform.OS === 'web') {
           window.alert('Upload Error: ' + (error.message || "Failed to upload image"));
        } else {
           Alert.alert('Upload Error', error.message || "Failed to upload image");
        }
      } finally {
        setLoading(false);
      }
    }
  };

  const handleSave = async () => {
    setLoading(true);
    const { error } = await supabase.auth.updateUser({
      data: { username: username, avatar_url: avatarUrl }
    });
    
    if (error) {
      Alert.alert('Error updating profile', error.message);
    } else {
      setIsEditing(false);
    }
    setLoading(false);
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        <View style={styles.headerRow}>
          <Text style={styles.headerTitle}>Profile</Text>
          {!isEditing ? (
            <TouchableOpacity onPress={() => setIsEditing(true)}>
              <FontAwesome name="pencil" size={20} color="#000" />
            </TouchableOpacity>
          ) : null}
        </View>

        <NeomorphicView style={styles.profileCard}>
          <TouchableOpacity onPress={pickImage} disabled={!isEditing || loading}>
            <View style={styles.avatarContainer}>
              {loading ? (
                <ActivityIndicator size="small" color="#FF9B9B" />
              ) : avatarUrl ? (
                <Image source={{ uri: avatarUrl }} style={styles.avatarImage} />
              ) : (
                <FontAwesome name="user" size={40} color="#FF9B9B" />
              )}
              {isEditing && !loading && (
                <View style={styles.editAvatarBadge}>
                  <FontAwesome name="camera" size={12} color="#FFF" />
                </View>
              )}
            </View>
          </TouchableOpacity>
          
          {isEditing ? (
            <NeomorphicInput
              style={styles.editNameInput}
              value={username}
              onChangeText={setUsername}
              placeholder="Your Name"
            />
          ) : (
            <Text style={styles.usernameText}>
              {username || 'NOTA User'}
            </Text>
          )}

          <Text style={styles.emailText}>
            {user?.email}
          </Text>
          
          {isEditing && (
            <NeomorphicButton 
              title={loading ? "Saving..." : "Save Profile"} 
              onPress={handleSave} 
              style={styles.saveButton} 
            />
          )}
        </NeomorphicView>

        {!isEditing && (
          <View style={styles.logoutContainer}>
            <NeomorphicButton 
              title="Log out" 
              onPress={handleLogout}
              style={styles.logoutButton}
            />
          </View>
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
    paddingTop: 20,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 40,
    paddingHorizontal: 10,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    letterSpacing: 2,
    color: '#000',
  },
  profileCard: {
    padding: 30,
    alignItems: 'center',
    borderRadius: 20,
    marginBottom: 40,
  },
  avatarContainer: {
    width: 90,
    height: 90,
    borderRadius: 45,
    backgroundColor: '#FFF',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
    shadowColor: '#D87A7A',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 5,
    elevation: 4,
    position: 'relative',
  },
  avatarImage: {
    width: 90,
    height: 90,
    borderRadius: 45,
  },
  editAvatarBadge: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    backgroundColor: '#FF9B9B',
    width: 26,
    height: 26,
    borderRadius: 13,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#FFF',
  },
  editNameInput: {
    width: '100%',
    textAlign: 'center',
    marginBottom: 10,
    fontSize: 16,
  },
  saveButton: {
    marginTop: 20,
    paddingVertical: 12,
    paddingHorizontal: 30,
  },
  usernameText: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#000',
    marginBottom: 5,
  },
  emailText: {
    fontSize: 14,
    color: '#777',
  },
  logoutContainer: {
    marginTop: 'auto',
    marginBottom: 100,
  },
  logoutButton: {
    paddingVertical: 15,
  },
});
