import { decode } from 'base64-arraybuffer';
import * as FileSystem from 'expo-file-system/legacy';
import * as ImagePicker from 'expo-image-picker';
import * as Notifications from 'expo-notifications';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  KeyboardAvoidingView, Platform,
  ScrollView,
  StyleSheet, Text,
  TextInput, TouchableOpacity,
  View
} from 'react-native';
import { supabase } from '../lib/supabase';

export default function NewNoteScreen() {
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [image, setImage] = useState(null); 
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  // Funksjon for å velge bilde
  const pickImage = async (useCamera = false) => {
    const { status } = useCamera 
      ? await ImagePicker.requestCameraPermissionsAsync() 
      : await ImagePicker.requestMediaLibraryPermissionsAsync();

    if (status !== 'granted') {
      Alert.alert('Tilgang nektet', 'Vi trenger tilgang til kamera/galleri for å legge til bilder.');
      return;
    }

    const result = await (useCamera 
      ? ImagePicker.launchCameraAsync({ allowsEditing: true, aspect: [9, 16], quality: 0.6 })
      : ImagePicker.launchImageLibraryAsync({ allowsEditing: false, aspect: [9, 16], quality: 0.6 }));

    if (!result.canceled) {
      const asset = result.assets[0];
      
      // Validering (Krav: 15MB & Format)
      const fileExt = asset.uri.split('.').pop().toLowerCase();
      const allowedTypes = ['jpg', 'jpeg', 'png', 'webp'];
      if (!allowedTypes.includes(fileExt)) {
        Alert.alert('Feil format', 'Vennligst bruk JPG, PNG eller WebP.');
        return;
      }

      const fileInfo = await FileSystem.getInfoAsync(asset.uri);
      if (fileInfo.size > 15 * 1024 * 1024) {
        Alert.alert('For stor fil', 'Bildet må være under 15MB.');
        return;
      }

      setImage(asset); //Lagrer i state for preview
    }
  };

  const saveNote = async () => {
    if (!title.trim() || !content.trim()) {
      Alert.alert('Tomme felt', 'Du må fylle inn både tittel og tekst.');
      return;
    }

    setLoading(true); //Deaktiverer knappen å starter spinner

    try {
      const { data: { user } } = await supabase.auth.getUser();
      let imageUrl = null;

      // Opplasting til Storage
      if (image) {
        const fileName = `${user.id}/${Date.now()}.jpg`;
        const base64 = await FileSystem.readAsStringAsync(image.uri, { encoding: 'base64' });
        
        const { error: uploadError } = await supabase.storage
          .from('note-images')
          .upload(fileName, decode(base64), { contentType: 'image/jpeg' });

        if (uploadError) throw uploadError;

        const { data: { publicUrl } } = supabase.storage.from('note-images').getPublicUrl(fileName);
        imageUrl = publicUrl;
      }

      // Lagre i DB
      const { error: dbError } = await supabase.from('notes').insert([{
        title: title.trim(),
        content: content.trim(),
        user_id: user.id,
        image_url: imageUrl,
        updated_at: new Date().toISOString()
      }]);

      if (dbError) throw dbError;

      // Notifikasjon
      await Notifications.scheduleNotificationAsync({
        content: { title: `Nytt notat: ${title}`, body: 'Notatet ditt er lagret!' },
        trigger: null,
      });

      router.back();
    } catch (error) {
      Alert.alert('Feil ved lagring', error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={styles.container}>
        
        <TextInput 
          style={styles.input} 
          placeholder="Tittel på notatet..." 
          value={title} 
          onChangeText={setTitle} 
        />

        <TextInput 
          style={[styles.input, styles.textArea]} 
          placeholder="Skriv notatet ditt her..." 
          value={content} 
          onChangeText={setContent} 
          multiline 
        />

        
        {image ? (
          <View style={styles.imageContainer}>
            <Image source={{ uri: image.uri }} style={styles.previewImage} />
            <TouchableOpacity style={styles.removeImage} onPress={() => setImage(null)}>
              <Text style={{ color: 'white', fontWeight: 'bold' }}>Fjern bilde</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.imagePlaceholder}>
            <Text style={{ color: '#aaa' }}>Ingen bilde valgt</Text>
          </View>
        )}

        {/* Knapper*/}
        <View style={styles.buttonRow}>
          <TouchableOpacity style={styles.mediaButton} onPress={() => pickImage(true)}>
            <Text style={styles.buttonText}>📸 Ta bilde</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.mediaButton} onPress={() => pickImage(false)}>
            <Text style={styles.buttonText}>🖼️ Galleri</Text>
          </TouchableOpacity>
        </View>

        {/* Lagre knapp*/}
        <TouchableOpacity 
          style={[styles.saveButton, loading && { backgroundColor: '#ccc' }]} 
          onPress={saveNote} 
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="white" />
          ) : (
            <Text style={styles.saveButtonText}>Lagre Notat</Text>
          )}
        </TouchableOpacity>

      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 20, backgroundColor: '#fff', minHeight: '100%' },
  input: {
    borderWidth: 1, borderColor: '#ddd', borderRadius: 8,
    padding: 15, marginBottom: 15, fontSize: 16, backgroundColor: '#f9f9f9'
  },
  textArea: { minHeight: 120, textAlignVertical: 'top' },
  imageContainer: { marginBottom: 20, position: 'relative' },
  previewImage: { width: '100%', height: 200, borderRadius: 10, resizeMode: 'cover' },
  removeImage: {
    position: 'absolute', top: 10, right: 10, 
    backgroundColor: 'rgba(255,0,0,0.7)', padding: 8, borderRadius: 5
  },
  imagePlaceholder: {
    width: '100%', height: 100, borderRadius: 10, borderWidth: 1, 
    borderColor: '#eee', borderStyle: 'dashed', 
    justifyContent: 'center', alignItems: 'center', marginBottom: 20
  },
  buttonRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 30 },
  mediaButton: { 
    backgroundColor: '#eee', padding: 15, borderRadius: 8, width: '48%', alignItems: 'center' 
  },
  buttonText: { fontWeight: '600', color: '#333' },
  saveButton: { 
    backgroundColor: '#007AFF', padding: 20, borderRadius: 10, alignItems: 'center' 
  },
  saveButtonText: { color: 'white', fontSize: 18, fontWeight: 'bold' },
});