// App.js - Complete React Native Notes App with Expo

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  FlatList,
  Image,
  Modal,
  ScrollView,
  Alert,
  StyleSheet,
  SafeAreaView,
  StatusBar,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as ImagePicker from 'expo-image-picker';
import { Ionicons } from '@expo/vector-icons';

export default function App() {
  const [currentScreen, setCurrentScreen] = useState('login');
  const [currentUser, setCurrentUser] = useState(null);
  const [users, setUsers] = useState({});
  const [notes, setNotes] = useState({});
  
  // Auth states
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [isSignUp, setIsSignUp] = useState(false);
  
  // Notes states
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState('lastUpdated');
  const [sortOrder, setSortOrder] = useState('desc');
  const [showSortModal, setShowSortModal] = useState(false);
  
  // Edit note states
  const [editingNote, setEditingNote] = useState(null);
  const [noteTitle, setNoteTitle] = useState('');
  const [noteBody, setNoteBody] = useState('');
  const [noteImage, setNoteImage] = useState('');

  // Profile dropdown state
  const [showProfileDropdown, setShowProfileDropdown] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const usersData = await AsyncStorage.getItem('users');
      const notesData = await AsyncStorage.getItem('notes');
      if (usersData) setUsers(JSON.parse(usersData));
      if (notesData) setNotes(JSON.parse(notesData));
    } catch (error) {
      console.error('Error loading data:', error);
    }
  };

  const saveUsers = async (newUsers) => {
    try {
      await AsyncStorage.setItem('users', JSON.stringify(newUsers));
      setUsers(newUsers);
    } catch (error) {
      console.error('Error saving users:', error);
    }
  };

  const saveNotes = async (newNotes) => {
    try {
      await AsyncStorage.setItem('notes', JSON.stringify(newNotes));
      setNotes(newNotes);
    } catch (error) {
      console.error('Error saving notes:', error);
    }
  };

  const handleAuth = () => {
    if (!username.trim() || !password.trim()) {
      Alert.alert('Error', 'Please enter both username and password');
      return;
    }

    if (isSignUp) {
      if (users[username]) {
        Alert.alert('Error', 'Username already exists');
        return;
      }
      const newUsers = { ...users, [username]: { password } };
      saveUsers(newUsers);
      Alert.alert('Success', 'Account created! Please login.');
      setIsSignUp(false);
      setPassword('');
    } else {
      if (!users[username] || users[username].password !== password) {
        Alert.alert('Error', 'Invalid username or password');
        return;
      }
      setCurrentUser(username);
      setCurrentScreen('notes');
      setUsername('');
      setPassword('');
    }
  };

  const handleLogout = () => {
    Alert.alert('Logout', 'Are you sure you want to logout?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Logout',
        onPress: () => {
          setCurrentUser(null);
          setUsername('');
          setPassword('');
          setSearchQuery('');
          setCurrentScreen('login');
          setShowProfileDropdown(false);
        },
      },
    ]);
  };

  const handleSwitchAccount = () => {
    Alert.alert('Switch Account', 'Are you sure you want to switch account?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Switch',
        onPress: () => {
          setCurrentUser(null);
          setUsername('');
          setPassword('');
          setSearchQuery('');
          setCurrentScreen('login');
          setShowProfileDropdown(false);
        },
      },
    ]);
  };

  const getUserNotes = () => {
    if (!currentUser || !notes[currentUser]) return [];
    return Object.entries(notes[currentUser]).map(([id, note]) => ({
      id,
      ...note,
    }));
  };

  const getFilteredAndSortedNotes = () => {
    let userNotes = getUserNotes();

    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      userNotes = userNotes.filter(
        (note) =>
          note.title.toLowerCase().includes(query) ||
          note.body.toLowerCase().includes(query)
      );
    }

    userNotes.sort((a, b) => {
      let comparison = 0;
      if (sortBy === 'lastUpdated') {
        comparison = new Date(b.lastUpdated) - new Date(a.lastUpdated);
      } else if (sortBy === 'title') {
        comparison = a.title.localeCompare(b.title);
      }
      return sortOrder === 'desc' ? comparison : -comparison;
    });

    return userNotes;
  };

  const openNoteEditor = (note = null) => {
    if (note) {
      setEditingNote(note.id);
      setNoteTitle(note.title);
      setNoteBody(note.body);
      setNoteImage(note.image || '');
    } else {
      setEditingNote('new');
      setNoteTitle('');
      setNoteBody('');
      setNoteImage('');
    }
    setCurrentScreen('edit');
  };

  const saveNote = () => {
    if (!noteTitle.trim()) {
      Alert.alert('Error', 'Please enter a title');
      return;
    }

    const noteId = editingNote === 'new' ? Date.now().toString() : editingNote;
    const noteData = {
      title: noteTitle,
      body: noteBody,
      image: noteImage,
      lastUpdated: new Date().toISOString(),
    };

    const userNotes = notes[currentUser] || {};
    const newNotes = {
      ...notes,
      [currentUser]: {
        ...userNotes,
        [noteId]: noteData,
      },
    };

    saveNotes(newNotes);
    setCurrentScreen('notes');
    setEditingNote(null);
  };

  const deleteNote = (noteId) => {
    Alert.alert('Delete Note', 'Are you sure you want to delete this note?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => {
          const userNotes = { ...notes[currentUser] };
          delete userNotes[noteId];
          const newNotes = { ...notes, [currentUser]: userNotes };
          saveNotes(newNotes);
        },
      },
    ]);
  };

  const pickImage = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    
    if (status !== 'granted') {
      Alert.alert('Permission Required', 'Please grant camera roll permissions');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.8,
    });

    if (!result.canceled) {
      setNoteImage(result.assets[0].uri);
    }
  };

  // LOGIN SCREEN
  if (currentScreen === 'login') {
    return (
      <SafeAreaView style={styles.container}>
        <StatusBar barStyle="dark-content" />
        <KeyboardAvoidingView 
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.authContainer}
        >
          <Text style={styles.logo}>📝</Text>
          <Text style={styles.authTitle}>
            {isSignUp ? 'Create Account' : 'Welcome Back'}
          </Text>

          <TextInput
            style={styles.input}
            placeholder="Username"
            value={username}
            onChangeText={setUsername}
            autoCapitalize="none"
            autoCorrect={false}
          />
          <TextInput
            style={styles.input}
            placeholder="Password"
            value={password}
            onChangeText={setPassword}
            secureTextEntry
          />

          <TouchableOpacity style={styles.primaryButton} onPress={handleAuth}>
            <Text style={styles.primaryButtonText}>
              {isSignUp ? 'Sign Up' : 'Login'}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity onPress={() => setIsSignUp(!isSignUp)}>
            <Text style={styles.switchAuthText}>
              {isSignUp
                ? 'Already have an account? Login'
                : "Don't have an account? Sign Up"}
            </Text>
          </TouchableOpacity>
        </KeyboardAvoidingView>
      </SafeAreaView>
    );
  }

  // EDIT NOTE SCREEN
  if (currentScreen === 'edit') {
    return (
      <SafeAreaView style={styles.container}>
        <StatusBar barStyle="dark-content" />
        <View style={styles.header}>
          <TouchableOpacity onPress={() => setCurrentScreen('notes')}>
            <Text style={styles.headerButton}>Cancel</Text>
          </TouchableOpacity>
          <Text style={styles.headerTitle}>
            {editingNote === 'new' ? 'New Note' : 'Edit Note'}
          </Text>
          <TouchableOpacity onPress={saveNote}>
            <Text style={[styles.headerButton, styles.saveButton]}>Save</Text>
          </TouchableOpacity>
        </View>

        <KeyboardAvoidingView 
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={{ flex: 1 }}
        >
          <ScrollView style={styles.editContainer}>
            <TextInput
              style={styles.noteTitleInput}
              placeholder="Title"
              value={noteTitle}
              onChangeText={setNoteTitle}
              placeholderTextColor="#999"
            />

            <TextInput
              style={styles.noteBodyInput}
              placeholder="Start typing..."
              value={noteBody}
              onChangeText={setNoteBody}
              multiline
              placeholderTextColor="#999"
            />

            {noteImage ? (
              <View style={styles.imagePreviewContainer}>
                <Image source={{ uri: noteImage }} style={styles.imagePreview} />
                <TouchableOpacity
                  style={styles.removeImageButton}
                  onPress={() => setNoteImage('')}
                >
                  <Ionicons name="close" size={20} color="#fff" />
                </TouchableOpacity>
              </View>
            ) : (
              <TouchableOpacity style={styles.addImageButton} onPress={pickImage}>
                <Ionicons name="camera-outline" size={24} color="#007AFF" />
                <Text style={styles.addImageText}>Add Image</Text>
              </TouchableOpacity>
            )}
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    );
  }

  // NOTES LIST SCREEN
  const filteredNotes = getFilteredAndSortedNotes();

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" />
      
      {/* Profile Dropdown Modal */}
      <Modal
        visible={showProfileDropdown}
        transparent
        animationType="fade"
        onRequestClose={() => setShowProfileDropdown(false)}
      >
        <TouchableOpacity
          style={styles.dropdownOverlay}
          activeOpacity={1}
          onPress={() => setShowProfileDropdown(false)}
        >
          <View style={styles.dropdownContainer}>
            <View style={styles.dropdownHeader}>
              <Text style={styles.dropdownUsername}>{currentUser}</Text>
              <Text style={styles.dropdownEmail}>User Account</Text>
            </View>
            
            <TouchableOpacity 
              style={styles.dropdownOption}
              onPress={handleSwitchAccount}
            >
              <Ionicons name="swap-horizontal-outline" size={20} color="#000" />
              <Text style={styles.dropdownOptionText}>Switch Account</Text>
            </TouchableOpacity>
            
            <View style={styles.dropdownDivider} />
            
            <TouchableOpacity 
              style={[styles.dropdownOption, styles.logoutOption]}
              onPress={handleLogout}
            >
              <Ionicons name="log-out-outline" size={20} color="#FF3B30" />
              <Text style={[styles.dropdownOptionText, styles.logoutText]}>Logout</Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>

      <View style={styles.header}>
        <Text style={styles.headerTitle}>My Notes</Text>
        <TouchableOpacity 
          style={styles.profileButton}
          onPress={() => setShowProfileDropdown(true)}
        >
          <View style={styles.profileIcon}>
            <Text style={styles.profileIconText}>
              {currentUser ? currentUser.charAt(0).toUpperCase() : 'U'}
            </Text>
          </View>
        </TouchableOpacity>
      </View>

      <View style={styles.searchContainer}>
        <View style={styles.searchBar}>
          <Ionicons name="search-outline" size={20} color="#999" />
          <TextInput
            style={styles.searchInput}
            placeholder="Search notes..."
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
        </View>
        <TouchableOpacity
          style={styles.sortButton}
          onPress={() => setShowSortModal(true)}
        >
          <Ionicons name="filter-outline" size={20} color="#007AFF" />
        </TouchableOpacity>
      </View>

      <FlatList
        data={filteredNotes}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.notesList}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyText}>No notes yet</Text>
            <Text style={styles.emptySubtext}>Tap + to create your first note</Text>
          </View>
        }
        renderItem={({ item }) => (
          <TouchableOpacity
            style={styles.noteCard}
            onPress={() => openNoteEditor(item)}
          >
            <View style={styles.noteContent}>
              <Text style={styles.noteTitle} numberOfLines={1}>
                {item.title}
              </Text>
              <Text style={styles.notePreview} numberOfLines={2}>
                {item.body || 'No content'}
              </Text>
              <Text style={styles.noteDate}>
                {new Date(item.lastUpdated).toLocaleDateString()}
              </Text>
            </View>
            {item.image && (
              <Image source={{ uri: item.image }} style={styles.noteThumbnail} />
            )}
            <View style={styles.noteActions}>
              <TouchableOpacity
                onPress={(e) => {
                  e.stopPropagation();
                  openNoteEditor(item);
                }}
                style={styles.actionButton}
              >
                <Ionicons name="create-outline" size={20} color="#007AFF" />
              </TouchableOpacity>
              <TouchableOpacity
                onPress={(e) => {
                  e.stopPropagation();
                  deleteNote(item.id);
                }}
                style={styles.actionButton}
              >
                <Ionicons name="trash-outline" size={20} color="#FF3B30" />
              </TouchableOpacity>
            </View>
          </TouchableOpacity>
        )}
      />

      <TouchableOpacity style={styles.fab} onPress={() => openNoteEditor()}>
        <Ionicons name="add" size={32} color="#fff" />
      </TouchableOpacity>

      {/* SORT MODAL */}
      <Modal visible={showSortModal} transparent animationType="fade">
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setShowSortModal(false)}
        >
          <View style={styles.sortModal}>
            <Text style={styles.sortTitle}>Sort By</Text>
            {[
              { key: 'lastUpdated', label: 'Last Updated' },
              { key: 'title', label: 'Title' },
            ].map((option) => (
              <TouchableOpacity
                key={option.key}
                style={styles.sortOption}
                onPress={() => {
                  if (sortBy === option.key) {
                    setSortOrder(sortOrder === 'desc' ? 'asc' : 'desc');
                  } else {
                    setSortBy(option.key);
                    setSortOrder('desc');
                  }
                  setShowSortModal(false);
                }}
              >
                <Text style={styles.sortOptionText}>{option.label}</Text>
                {sortBy === option.key && (
                  <Ionicons 
                    name={sortOrder === 'desc' ? 'arrow-down' : 'arrow-up'} 
                    size={20} 
                    color="#007AFF" 
                  />
                )}
              </TouchableOpacity>
            ))}
          </View>
        </TouchableOpacity>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F2F2F7',
  },
  authContainer: {
    flex: 1,
    justifyContent: 'center',
    padding: 24,
  },
  logo: {
    fontSize: 72,
    textAlign: 'center',
    marginBottom: 16,
  },
  authTitle: {
    fontSize: 32,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 40,
    color: '#000',
  },
  input: {
    backgroundColor: '#fff',
    padding: 16,
    borderRadius: 12,
    fontSize: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#E5E5EA',
  },
  primaryButton: {
    backgroundColor: '#007AFF',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 8,
  },
  primaryButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
  },
  switchAuthText: {
    color: '#007AFF',
    textAlign: 'center',
    marginTop: 20,
    fontSize: 16,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E5EA',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#000',
  },
  headerButton: {
    fontSize: 17,
    color: '#007AFF',
  },
  saveButton: {
    fontWeight: '600',
  },
  profileButton: {
    padding: 4,
  },
  profileIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#007AFF',
    justifyContent: 'center',
    alignItems: 'center',
  },
  profileIconText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  dropdownOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-start',
    paddingTop: 60,
    alignItems: 'flex-end',
    paddingRight: 16,
  },
  dropdownContainer: {
    backgroundColor: '#fff',
    borderRadius: 14,
    width: 200,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
    overflow: 'hidden',
  },
  dropdownHeader: {
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F2F2F7',
  },
  dropdownUsername: {
    fontSize: 16,
    fontWeight: '600',
    color: '#000',
    marginBottom: 4,
  },
  dropdownEmail: {
    fontSize: 14,
    color: '#8E8E93',
  },
  dropdownOption: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    gap: 12,
  },
  dropdownOptionText: {
    fontSize: 16,
    color: '#000',
  },
  dropdownDivider: {
    height: 1,
    backgroundColor: '#F2F2F7',
  },
  logoutOption: {
    backgroundColor: '#FFF5F5',
  },
  logoutText: {
    color: '#FF3B30',
    fontWeight: '500',
  },
  searchContainer: {
    flexDirection: 'row',
    padding: 16,
    backgroundColor: '#fff',
    gap: 12,
  },
  searchBar: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F2F2F7',
    borderRadius: 10,
    padding: 12,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    color: '#000',
  },
  sortButton: {
    width: 44,
    height: 44,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F2F2F7',
    borderRadius: 10,
  },
  notesList: {
    padding: 16,
  },
  emptyContainer: {
    alignItems: 'center',
    marginTop: 100,
  },
  emptyText: {
    fontSize: 22,
    fontWeight: '600',
    color: '#8E8E93',
    marginBottom: 8,
  },
  emptySubtext: {
    fontSize: 16,
    color: '#8E8E93',
  },
  noteCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
  },
  noteContent: {
    flex: 1,
  },
  noteTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#000',
    marginBottom: 6,
  },
  notePreview: {
    fontSize: 15,
    color: '#8E8E93',
    marginBottom: 8,
  },
  noteDate: {
    fontSize: 13,
    color: '#C7C7CC',
  },
  noteThumbnail: {
    width: 60,
    height: 60,
    borderRadius: 8,
    marginLeft: 12,
  },
  noteActions: {
    flexDirection: 'row',
    marginLeft: 12,
    gap: 8,
  },
  actionButton: {
    padding: 8,
  },
  fab: {
    position: 'absolute',
    right: 20,
    bottom: 20,
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#007AFF',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 5,
    elevation: 8,
  },
  editContainer: {
    flex: 1,
    padding: 16,
  },
  noteTitleInput: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#000',
    marginBottom: 16,
  },
  noteBodyInput: {
    fontSize: 18,
    color: '#000',
    minHeight: 300,
    textAlignVertical: 'top',
  },
  addImageButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 16,
    backgroundColor: '#F2F2F7',
    borderRadius: 12,
    marginTop: 16,
  },
  addImageText: {
    fontSize: 17,
    color: '#007AFF',
    fontWeight: '500',
  },
  imagePreviewContainer: {
    marginTop: 16,
    position: 'relative',
  },
  imagePreview: {
    width: '100%',
    height: 250,
    borderRadius: 12,
  },
  removeImageButton: {
    position: 'absolute',
    top: 12,
    right: 12,
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(0,0,0,0.7)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  sortModal: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 24,
  },
  sortTitle: {
    fontSize: 22,
    fontWeight: '600',
    marginBottom: 20,
    color: '#000',
  },
  sortOption: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 18,
    borderRadius: 12,
    backgroundColor: '#F2F2F7',
    marginBottom: 10,
  },
  sortOptionText: {
    fontSize: 17,
    color: '#000',
  },
});

// package.json dependencies needed:
/*
{
  "dependencies": {
    "react": "18.2.0",
    "react-native": "0.72.6",
    "expo": "~49.0.15",
    "@react-native-async-storage/async-storage": "1.18.2",
    "expo-image-picker": "~14.3.2"
  }
}
*/

// Installation commands:
// npx create-expo-app NotesApp
// cd NotesApp
// npx expo install @react-native-async-storage/async-storage
// npx expo install expo-image-picker
// Replace App.js with this code
// npx expo start