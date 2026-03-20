import { useFocusEffect, useRouter } from 'expo-router';
import React, { useState } from 'react';
import {
    Alert,
    FlatList,
    Image,
    SafeAreaView,
    StyleSheet,
    Text,
    TouchableOpacity
} from 'react-native';
import { supabase } from '../lib/supabase';

export default function HomeScreen() {
    const [notes, setNotes] = useState([]);
    const [loading, setLoading] = useState(true);
    const router = useRouter();

    // Henter notater
    useFocusEffect(
        React.useCallback(() => {
            loadNotes();
        }, [])
    );

    const loadNotes = async () => {
        setLoading(true);
        try {
            //Hente notater
            const { data, error } = await supabase
                .from('notes')
                .select('*')
                .order('created_at', { ascending: false }); // Nyeste notater først

            if (error) throw error;
            setNotes(data || []);
        } catch (error) {
            console.log('Feil ved lasting fra Supabase:', error.message);
            Alert.alert('Feil', 'Kunne ikke hente notater fra skyen');
        } finally {
            setLoading(false);
        }
    };

    const handleLogout = async () => {
        const { error } = await supabase.auth.signOut();
        if (error) Alert.alert('Feil', 'Kunne ikke logge ut');
        
    };

    return (
        <SafeAreaView style={styles.container}>
            <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
                <Text style={styles.logoutText}>Logg ut</Text>
            </TouchableOpacity>

            <FlatList
                data={notes}
                keyExtractor={(item) => item.id.toString()}
                renderItem={({ item }) => (
    <TouchableOpacity
        style={styles.noteItem}
        onPress={() => router.push(`/note-details?id=${item.id}`)}
    >
        {item.image_url && (
            <Image 
                source={{ uri: item.image_url }} 
                style={styles.noteImage}
                resizeMode="contain" 
            />
        )}

        <Text style={styles.noteTitle}>{item.title}</Text>
        
        <Text style={styles.notePreview} numberOfLines={2}>
            {item.content}
        </Text>
        
        <Text style={styles.noteDate}>
            Sist endret: {new Date(item.updated_at || item.created_at).toLocaleString('nb-NO')}
        </Text>
    </TouchableOpacity>
)}
                ListEmptyComponent={
                    <Text style={styles.emptyText}>
                        {loading ? 'Laster...' : 'Ingen notater enda. Opprett et nytt!'}
                    </Text>
                }
                contentContainerStyle={notes.length === 0 && styles.emptyContainer}
            />

            <TouchableOpacity
                style={styles.addButton}
                onPress={() => router.push('/new-note')}
            >
                <Text style={styles.addButtonText}>+ Nytt Notat</Text>
            </TouchableOpacity>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#f5f5f5',
    },
    noteImage: {
        width: '100%',
        height: 250, 
        borderRadius: 4,
        marginBottom: 10,
        backgroundColor: '#eee', 
    },
    logoutButton: {
        alignSelf: 'flex-end',
        marginRight: 15,
        marginTop: 10,
        padding: 8,
    },
    logoutText: {
        color: '#FF3B30',
        fontWeight: 'bold',
    },
    noteItem: {
        backgroundColor: 'white',
        padding: 15,
        marginHorizontal: 15,
        marginVertical: 8,
        borderRadius: 10,
        borderWidth: 1,
        borderColor: '#ddd',
    },
    noteTitle: {
        fontSize: 18,
        fontWeight: 'bold',
        marginBottom: 5,
        color: '#333',
    },
    notePreview: {
        fontSize: 14,
        color: '#666',
    },
    noteDate: {
        fontSize: 11,
        color: '#999',
        marginTop: 8,
    },
    emptyContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    emptyText: {
        fontSize: 16,
        color: '#999',
        textAlign: 'center',
    },
    addButton: {
        position: 'absolute',
        bottom: 30,
        right: 20,
        backgroundColor: '#007AFF',
        paddingHorizontal: 25,
        paddingVertical: 15,
        borderRadius: 30,
        elevation: 5,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.25,
        shadowRadius: 3.84,
    },
    addButtonText: {
        color: 'white',
        fontSize: 16,
        fontWeight: 'bold',
    },
});