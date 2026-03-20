import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator, Alert,
  Image, KeyboardAvoidingView, Platform,
  SafeAreaView, ScrollView, StyleSheet,
  Text, TextInput, TouchableOpacity, View
} from 'react-native';
import { supabase } from '../lib/supabase';

export default function NoteDetailsScreen() {
  const { id } = useLocalSearchParams();
  const [note, setNote] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  
  // States for redigering
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [imageUrl, setImageUrl] = useState(null);
  
  const router = useRouter();

  useEffect(() => {
    loadNote();
  }, [id]);

  const loadNote = async () => {
    try {
      const { data, error } = await supabase
        .from('notes')
        .select('*')
        .eq('id', id)
        .single();

      if (error) throw error;

      setNote(data);
      setTitle(data.title);
      setContent(data.content);
      setImageUrl(data.image_url); 
    } catch (error) {
      console.log('Feil ved henting:', error.message);
      Alert.alert('Feil', 'Kunne ikke hente notatet');
    } finally {
      setLoading(false);
    }
  };

  
  const handleUpdate = async () => {
    if (!title.trim() || !content.trim()) {
      Alert.alert('Feil', 'Feltene kan ikke være tomme');
      return;
    }

    try {
      // Oppdaterer tittel, innhold, bilde-URL og updated_at
      const { error } = await supabase
        .from('notes')
        .update({ 
          title: title.trim(), 
          content: content.trim(),
          image_url: imageUrl, 
          updated_at: new Date().toISOString() 
        })
        .eq('id', id);

      if (error) throw error;

      Alert.alert('Suksess', 'Notatet ble oppdatert!');
      setIsEditing(false);
      loadNote(); 
    } catch (error) {
      console.log('Update error:', error.message);
      Alert.alert('Feil', 'Kunne ikke oppdatere notatet');
    }
  };

  
  const deleteNote = async () => {
    Alert.alert(
      'Slett notat',
      'Er du sikker på at du vil slette dette notatet permanent?',
      [
        { text: 'Avbryt', style: 'cancel' },
        {
          text: 'Slett',
          style: 'destructive',
          onPress: async () => {
            try {
              const { error } = await supabase
                .from('notes')
                .delete()
                .eq('id', id);

              if (error) throw error;
              router.back();
            } catch (error) {
              Alert.alert('Feil', 'Kunne ikke slette notatet');
            }
          },
        },
      ]
    );
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <ActivityIndicator size="large" style={{ marginTop: 50 }} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={styles.scrollContent}>
          {isEditing ? (
            //redigerins modus
            <View>
              <TextInput 
                style={styles.inputTitle} 
                value={title} 
                onChangeText={setTitle} 
                placeholder="Tittel..."
              />
              
              {/* Vise bilde før opplast*/}
              {imageUrl && (
                <View style={styles.imageEditContainer}>
                  <Image source={{ uri: imageUrl }} style={styles.editImagePreview} />
                  <TouchableOpacity style={styles.removeImageButton} onPress={() => setImageUrl(null)}>
                    <Text style={styles.removeImageText}>Fjern bilde</Text>
                  </TouchableOpacity>
                </View>
              )}

              <TextInput 
                style={styles.inputContent} 
                value={content} 
                onChangeText={setContent} 
                multiline 
                placeholder="Innhold..."
              />
              
              <TouchableOpacity style={styles.saveButton} onPress={handleUpdate}>
                <Text style={styles.buttonText}>Lagre endringer</Text>
              </TouchableOpacity>
              
              <TouchableOpacity onPress={() => { setIsEditing(false); loadNote(); }}>
                <Text style={styles.cancelText}>Avbryt</Text>
              </TouchableOpacity>
            </View>
          ) : (
            
            <View>
             
              {note?.image_url && (
                <Image 
                  source={{ uri: note.image_url }} 
                  style={styles.detailImage}
                  resizeMode="contain" 
                />
              )}

              <Text style={styles.title}>{note?.title}</Text>
              <Text style={styles.date}>
                Sist endret: {new Date(note?.updated_at || note?.created_at).toLocaleString('nb-NO')}
              </Text>
              <Text style={styles.content}>{note?.content}</Text>
              
              <TouchableOpacity style={styles.editButton} onPress={() => setIsEditing(true)}>
                <Text style={styles.buttonText}>Rediger notat</Text>
              </TouchableOpacity>
            </View>
          )}
        </ScrollView>

        
        {!isEditing && (
          <TouchableOpacity style={styles.deleteButton} onPress={deleteNote}>
            <Text style={styles.deleteButtonText}>Slett Notat</Text>
          </TouchableOpacity>
        )}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  scrollContent: { padding: 20 },
  
  
  detailImage: { width: '100%', height: 300, borderRadius: 10, marginBottom: 20, backgroundColor: '#eee' },
  title: { fontSize: 24, fontWeight: 'bold', color: '#333', marginBottom: 5 },
  date: { fontSize: 12, color: '#999', marginBottom: 20 },
  content: { fontSize: 16, lineHeight: 24, color: '#333', paddingBottom: 30 },
  

  inputTitle: { backgroundColor: 'white', padding: 15, borderRadius: 10, fontSize: 18, fontWeight: 'bold', marginBottom: 15, borderWidth: 1, borderColor: '#ddd' },
  inputContent: { backgroundColor: 'white', padding: 15, borderRadius: 10, fontSize: 16, minHeight: 200, borderWidth: 1, borderColor: '#ddd', textAlignVertical: 'top', marginBottom: 15 },
  imageEditContainer: { marginBottom: 15, position: 'relative' },
  editImagePreview: { width: '100%', height: 150, borderRadius: 10, resizeMode: 'cover' },
  removeImageButton: { position: 'absolute', top: 10, right: 10, backgroundColor: 'rgba(255,0,0,0.7)', padding: 8, borderRadius: 5 },
  removeImageText: { color: 'white', fontWeight: 'bold', fontSize: 12 },

  
  editButton: { backgroundColor: '#34C759', padding: 15, borderRadius: 10, alignItems: 'center', marginTop: 10, marginBottom: 20 },
  saveButton: { backgroundColor: '#007AFF', padding: 15, borderRadius: 10, alignItems: 'center', marginTop: 10 },
  deleteButton: { backgroundColor: '#FF3B30', padding: 18, margin: 15, borderRadius: 10, alignItems: 'center' },
  buttonText: { color: 'white', fontWeight: 'bold', fontSize: 16 },
  deleteButtonText: { color: 'white', fontWeight: 'bold', fontSize: 16 },
  cancelText: { textAlign: 'center', color: '#666', marginTop: 20, marginBottom: 10 },
});