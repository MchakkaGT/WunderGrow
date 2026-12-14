import React, { useState, useEffect } from 'react';
import { StyleSheet, View, ScrollView, TouchableOpacity, Modal, TextInput, Alert, ActivityIndicator } from 'react-native';
import { ThemedText } from '@/components/themed-text';
import { WunderGrowColors } from '@/constants/theme';
import { useAuth } from '@/hooks/use-auth';
import { useRole } from '@/hooks/use-role';
import { get, ref, set, update, remove, push } from 'firebase/database';
import { auth, database, createStudentUser } from '@/services/firebase';

export default function AdminDashboard() {
  const { user } = useAuth();
  const { role } = useRole();
  const [groups, setGroups] = useState<any[]>([]);
  const [selectedGroup, setSelectedGroup] = useState<any | null>(null);
  const [students, setStudents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  
  const [addGroupModalVisible, setAddGroupModalVisible] = useState(false);
  const [newGroupName, setNewGroupName] = useState('');

  const [addStudentModalVisible, setAddStudentModalVisible] = useState(false);
  const [newUsername, setNewUsername] = useState('');
  const [newPassword, setNewPassword] = useState('');
  
  const [createdStudentInfo, setCreatedStudentInfo] = useState<{username: string, password: string} | null>(null);

  const [viewStudentModalVisible, setViewStudentModalVisible] = useState(false);
  const [selectedStudent, setSelectedStudent] = useState<any | null>(null);
  const [passwordRevealed, setPasswordRevealed] = useState(false);

  useEffect(() => {
    if (!user || !role) return;
    if (role === 'parent') {
      const parentGroup = { id: 'parent-children', name: 'My Children' };
      setSelectedGroup(parentGroup);
      fetchStudentsForParent();
    } else {
      fetchGroups();
    }
  }, [user, role]);

  const fetchStudentsForParent = async () => {
    if (!user) return;
    setLoading(true);
    try {
      const snap = await get(ref(database, `users/${user.uid}/students`));
      const parentStudents = snap.val() || {};
      const studentIds = Object.keys(parentStudents);
      const studentData = await Promise.all(
        studentIds.map(async (id) => {
          const storedMeta: any = parentStudents[id] || {};
          let sData: any = {};
          let lData: any = {};
          let bCount = 0;
          try {
            const sSnap = await get(ref(database, `users/${id}`));
            const bSnap = await get(ref(database, `userBadges/${id}`));
            const lSnap = await get(ref(database, `leaderboard/${id}`));
            sData = sSnap.val() || {};
            lData = lSnap.val() || {};
            bCount = bSnap.exists() ? Object.keys(bSnap.val()).length : 0;
          } catch (e) {
            // Teacher cannot read student profiles directly — fallback to stored metadata
            try {
              const lSnap = await get(ref(database, `leaderboard/${id}`));
              lData = lSnap.val() || {};
            } catch (le) {}
          }
          return { 
            id, 
            ...sData,
            ...lData,
            username: sData.username || storedMeta.username || 'Unknown',
            password: storedMeta.password || (typeof storedMeta === 'string' ? storedMeta : ''),
            badgesCount: bCount 
          };
        })
      );
      setStudents(studentData);
    } catch (e) {
      console.log(e);
    }
    setLoading(false);
  };

  const fetchGroups = async () => {
    if (!user) return;
    setLoading(true);
    try {
      const snap = await get(ref(database, `users/${user.uid}/groups`));
      if (snap.exists()) {
        const groupsData = snap.val();
        const groupsList = Object.keys(groupsData).map(key => ({
          id: key,
          name: groupsData[key].name,
          students: groupsData[key].students || {}
        }));
        setGroups(groupsList);
      } else {
        setGroups([]);
      }
    } catch (e) {
      console.log(e);
    }
    setLoading(false);
  };

  const fetchStudentsForGroup = async (groupObj: any) => {
    setLoading(true);
    try {
      const studentIds = Object.keys(groupObj.students || {});
      const studentData = await Promise.all(
        studentIds.map(async (id) => {
          const storedMeta: any = groupObj.students[id] || {};
          let sData: any = {};
          let lData: any = {};
          let bCount = 0;
          try {
            const sSnap = await get(ref(database, `users/${id}`));
            const bSnap = await get(ref(database, `userBadges/${id}`));
            const lSnap = await get(ref(database, `leaderboard/${id}`));
            sData = sSnap.val() || {};
            lData = lSnap.val() || {};
            bCount = bSnap.exists() ? Object.keys(bSnap.val()).length : 0;
          } catch (e) {
            // Teacher cannot read student profiles directly — fallback to stored metadata
            try {
              const lSnap = await get(ref(database, `leaderboard/${id}`));
              lData = lSnap.val() || {};
            } catch (le) {}
          }
          return { 
            id, 
            ...sData,
            ...lData,
            username: sData.username || storedMeta.username || 'Unknown',
            password: storedMeta.password || (typeof storedMeta === 'string' ? storedMeta : ''),
            badgesCount: bCount 
          };
        })
      );
      setStudents(studentData);
    } catch (e) {
      console.log(e);
    }
    setLoading(false);
  };

  const handleCreateGroup = async () => {
    if (!newGroupName.trim() || !user) return;
    const newGroupRef = push(ref(database, `users/${user.uid}/groups`));
    await set(newGroupRef, { name: newGroupName.trim() });
    setNewGroupName('');
    setAddGroupModalVisible(false);
    fetchGroups();
  };

  const generateRandomCredentials = () => {
    const adjectives = ['Happy', 'Brave', 'Clever', 'Swift', 'Bright', 'Super', 'Mighty'];
    const nouns = ['Beetle', 'Worm', 'Plant', 'Sprout', 'Leaf', 'Bug', 'Tree'];
    const num = Math.floor(Math.random() * 999);
    const adj = adjectives[Math.floor(Math.random() * adjectives.length)];
    const noun = nouns[Math.floor(Math.random() * nouns.length)];
    setNewUsername(`${adj}${noun}${num}`);
    setNewPassword(`${adj.toLowerCase()}${num}`);
  };

  const handleAddStudent = async () => {
    if (!newUsername.trim() || !newPassword.trim()) {
      Alert.alert('Error', 'Username and password are required');
      return;
    }
    if (!user || !selectedGroup) return;
    try {
      setLoading(true);
      const uid = await createStudentUser(newUsername, newPassword, user.uid, role !== 'parent' ? selectedGroup?.id : undefined);
      
      if (role !== 'parent') {
        // Add to teacher's specific group (teacher is authenticated, this is allowed)
        try {
          await update(ref(database, `users/${user.uid}/groups/${selectedGroup.id}/students`), {
            [uid]: { username: newUsername, password: newPassword }
          });
        } catch (e) { console.log('[Admin] group student write:', e); }

        // groupId is already set during createStudentUser — no extra write needed
      }

      setCreatedStudentInfo({ username: newUsername, password: newPassword });
      setNewUsername('');
      setNewPassword('');
      
      if (role === 'parent') {
        fetchStudentsForParent();
      } else {
        const updatedGroupSnap = await get(ref(database, `users/${user.uid}/groups/${selectedGroup.id}`));
        const updatedGroup = { id: selectedGroup.id, ...updatedGroupSnap.val() };
        setSelectedGroup(updatedGroup);
        fetchStudentsForGroup(updatedGroup);
      }
    } catch (error: any) {
      // Only show alert if the CORE account creation failed
      if (error.message?.includes('already-in-use')) {
        Alert.alert('Error', 'A student with that username already exists.');
      } else if (error.message?.includes('weak-password')) {
        Alert.alert('Error', 'Password must be at least 6 characters.');
      } else if (!error.message?.includes('permission')) {
        // Suppress permission errors — account was still created successfully
        Alert.alert('Error', error.message);
      }
      setLoading(false);
    }
  };

  const removeStudent = async (studentId: string) => {
    if (!user || !selectedGroup) return;
    try {
      if (role !== 'parent') {
        await remove(ref(database, `users/${user.uid}/groups/${selectedGroup.id}/students/${studentId}`));
      }
      await remove(ref(database, `users/${user.uid}/students/${studentId}`));
      setViewStudentModalVisible(false);
      
      if (role === 'parent') {
        fetchStudentsForParent();
      } else {
        const updatedGroupSnap = await get(ref(database, `users/${user.uid}/groups/${selectedGroup.id}`));
        const updatedGroup = { id: selectedGroup.id, ...updatedGroupSnap.val() };
        setSelectedGroup(updatedGroup);
        fetchStudentsForGroup(updatedGroup);
      }
    } catch (e) {
      console.log(e);
    }
  };

  if (loading && groups.length === 0 && !selectedGroup) {
    return <View style={styles.container}><ActivityIndicator size="large" color={WunderGrowColors.primary} /></View>;
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        {selectedGroup && role !== 'parent' ? (
          <TouchableOpacity onPress={() => { setSelectedGroup(null); fetchGroups(); }} style={{ marginBottom: 12 }}>
            <ThemedText style={{ color: WunderGrowColors.white, fontFamily: 'Nunito_700Bold' }}>← Back to Groups</ThemedText>
          </TouchableOpacity>
        ) : null}
        <ThemedText type="title" style={styles.title}>
          {selectedGroup ? selectedGroup.name : (role === 'teacher' ? 'Teacher Dashboard' : 'Parent Dashboard')}
        </ThemedText>
        <ThemedText style={styles.subtitle}>
          {selectedGroup ? 'Manage students in this group' : 'Manage your groups and view progress'}
        </ThemedText>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {!selectedGroup ? (
          // GROUPS VIEW
          <View>
            <View style={styles.sectionHeaderRow}>
              <ThemedText type="subtitle" style={styles.sectionTitle}>Your Groups</ThemedText>
              <TouchableOpacity style={styles.addButton} onPress={() => setAddGroupModalVisible(true)}>
                <ThemedText style={styles.addButtonText}>+ Create Group</ThemedText>
              </TouchableOpacity>
            </View>

            {groups.length === 0 ? (
              <View style={styles.emptyState}>
                <ThemedText style={styles.emptyStateEmoji}>📂</ThemedText>
                <ThemedText style={styles.emptyStateText}>You don't have any groups yet.</ThemedText>
                <TouchableOpacity style={[styles.button, { marginTop: 16 }]} onPress={() => setAddGroupModalVisible(true)}>
                  <ThemedText style={styles.buttonText}>Create Your First Group</ThemedText>
                </TouchableOpacity>
              </View>
            ) : (
              <View style={styles.grid}>
                {groups.map(group => (
                  <TouchableOpacity 
                    key={group.id} 
                    style={styles.card}
                    onPress={() => {
                      setSelectedGroup(group);
                      fetchStudentsForGroup(group);
                    }}
                  >
                    <ThemedText style={styles.cardEmoji}>📁</ThemedText>
                    <ThemedText style={styles.cardTitle}>{group.name}</ThemedText>
                    <ThemedText style={styles.cardDesc}>{Object.keys(group.students || {}).length} Students</ThemedText>
                  </TouchableOpacity>
                ))}
              </View>
            )}
          </View>
        ) : (
          // STUDENTS VIEW
          <View>
            <View style={styles.sectionHeaderRow}>
              <ThemedText type="subtitle" style={styles.sectionTitle}>Students</ThemedText>
              <TouchableOpacity 
                style={styles.addButton}
                onPress={() => {
                  generateRandomCredentials();
                  setCreatedStudentInfo(null);
                  setAddStudentModalVisible(true);
                }}
              >
                <ThemedText style={styles.addButtonText}>+ Add Student</ThemedText>
              </TouchableOpacity>
            </View>

            {loading ? (
              <ActivityIndicator size="large" color={WunderGrowColors.primary} />
            ) : students.length === 0 ? (
              <View style={styles.emptyState}>
                <ThemedText style={styles.emptyStateEmoji}>👤</ThemedText>
                <ThemedText style={styles.emptyStateText}>No students in this group yet.</ThemedText>
              </View>
            ) : (
              <View style={styles.grid}>
                {students.map((student) => (
                  <TouchableOpacity 
                    key={student.id} 
                    style={styles.card}
                    onPress={() => {
                      setSelectedStudent(student);
                      setPasswordRevealed(false);
                      setViewStudentModalVisible(true);
                    }}
                  >
                    <ThemedText style={styles.cardEmoji}>👤</ThemedText>
                    <ThemedText style={styles.cardTitle}>{student.username || student.email?.split('@')[0]}</ThemedText>
                    <ThemedText style={styles.cardDesc}>Level {student.level || 1}</ThemedText>
                  </TouchableOpacity>
                ))}
              </View>
            )}
          </View>
        )}
      </ScrollView>

      {/* CREATE GROUP MODAL */}
      <Modal visible={addGroupModalVisible} animationType="fade" transparent>
        <View style={styles.modalBg}>
          <View style={styles.modalCard}>
            <ThemedText type="title" style={styles.modalTitle}>Create Group</ThemedText>
            <ThemedText style={styles.inputLabel}>Group Name</ThemedText>
            <TextInput 
              style={[styles.input, { marginBottom: 20 }]}
              value={newGroupName}
              onChangeText={setNewGroupName}
              placeholder="e.g. Class 1, Period A"
            />
            <TouchableOpacity style={styles.button} onPress={handleCreateGroup}>
              <ThemedText style={styles.buttonText}>Create</ThemedText>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.button, styles.closeButton]} onPress={() => setAddGroupModalVisible(false)}>
              <ThemedText style={[styles.buttonText, { color: WunderGrowColors.primaryDark }]}>Cancel</ThemedText>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* ADD STUDENT MODAL */}
      <Modal visible={addStudentModalVisible} animationType="fade" transparent>
        <View style={styles.modalBg}>
          <View style={styles.modalCard}>
            {createdStudentInfo ? (
              <View>
                <ThemedText type="title" style={styles.modalTitle}>Student Created!</ThemedText>
                <View style={styles.successBox}>
                  <ThemedText style={styles.successLabel}>Please save these credentials:</ThemedText>
                  <ThemedText style={styles.successValue}>Username: {createdStudentInfo.username}</ThemedText>
                  <ThemedText style={styles.successValue}>Password: {createdStudentInfo.password}</ThemedText>
                </View>
                <TouchableOpacity style={styles.button} onPress={() => setAddStudentModalVisible(false)}>
                  <ThemedText style={styles.buttonText}>Done</ThemedText>
                </TouchableOpacity>
              </View>
            ) : (
              <View>
                <ThemedText type="title" style={styles.modalTitle}>Add New Student</ThemedText>
                
                <ThemedText style={styles.inputLabel}>Username</ThemedText>
                <View style={styles.inputRow}>
                  <TextInput 
                    style={[styles.input, { flex: 1, marginBottom: 0 }]}
                    value={newUsername}
                    onChangeText={setNewUsername}
                    placeholder="Username"
                    autoCapitalize="none"
                  />
                  <TouchableOpacity style={styles.regenButton} onPress={generateRandomCredentials}>
                    <ThemedText style={{ fontSize: 18 }}>🔄</ThemedText>
                  </TouchableOpacity>
                </View>

                <ThemedText style={[styles.inputLabel, { marginTop: 16 }]}>Password</ThemedText>
                <TextInput 
                  style={[styles.input, { marginBottom: 24 }]}
                  value={newPassword}
                  onChangeText={setNewPassword}
                  placeholder="Simple password"
                  autoCapitalize="none"
                />

                <TouchableOpacity style={styles.button} onPress={handleAddStudent}>
                  <ThemedText style={styles.buttonText}>{loading ? 'Creating...' : 'Create Account'}</ThemedText>
                </TouchableOpacity>
                <TouchableOpacity style={[styles.button, styles.closeButton]} onPress={() => setAddStudentModalVisible(false)} disabled={loading}>
                  <ThemedText style={[styles.buttonText, { color: WunderGrowColors.primaryDark }]}>Cancel</ThemedText>
                </TouchableOpacity>
              </View>
            )}
          </View>
        </View>
      </Modal>

      {/* VIEW STUDENT MODAL */}
      <Modal visible={viewStudentModalVisible} animationType="fade" transparent>
        <View style={styles.modalBg}>
          <View style={styles.modalCard}>
            {selectedStudent && (
              <>
                <ThemedText type="title" style={styles.modalTitle}>
                  {selectedStudent.username || selectedStudent.email?.split('@')[0]}
                </ThemedText>
                
                <View style={styles.statRow}>
                  <ThemedText style={styles.statLabel}>Level:</ThemedText>
                  <ThemedText style={styles.statValue}>{selectedStudent.level || 1}</ThemedText>
                </View>
                <View style={styles.statRow}>
                  <ThemedText style={styles.statLabel}>Last Active:</ThemedText>
                  <ThemedText style={styles.statValue}>
                    {selectedStudent.lastActive ? new Date(selectedStudent.lastActive).toLocaleDateString() + ' ' + new Date(selectedStudent.lastActive).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Just Joined'}
                  </ThemedText>
                </View>
                <View style={styles.statRow}>
                  <ThemedText style={styles.statLabel}>XP:</ThemedText>
                  <ThemedText style={styles.statValue}>{selectedStudent.xp || 0}</ThemedText>
                </View>
                {selectedStudent.password ? (
                  <View style={styles.statRow}>
                    <ThemedText style={styles.statLabel}>Password:</ThemedText>
                    <TouchableOpacity onPress={() => setPasswordRevealed(!passwordRevealed)}>
                      <ThemedText style={[styles.statValue, { textDecorationLine: 'underline' }]}>
                        {passwordRevealed ? selectedStudent.password : '•••••••• (tap to reveal)'}
                      </ThemedText>
                    </TouchableOpacity>
                  </View>
                ) : null}
                
                <View style={styles.statRow}>
                  <ThemedText style={styles.statLabel}>Farm Name:</ThemedText>
                  <ThemedText style={styles.statValue}>{selectedStudent.farmName || 'My Farm'}</ThemedText>
                </View>
                <View style={styles.statRow}>
                  <ThemedText style={styles.statLabel}>Modules Done:</ThemedText>
                  <ThemedText style={styles.statValue}>
                    {Object.values(selectedStudent.modules || {}).filter(Boolean).length}
                  </ThemedText>
                </View>
                <View style={styles.statRow}>
                  <ThemedText style={styles.statLabel}>Badges Earned:</ThemedText>
                  <ThemedText style={styles.statValue}>{selectedStudent.badgesCount || 0}</ThemedText>
                </View>

                <TouchableOpacity style={[styles.button, { backgroundColor: WunderGrowColors.red }]} onPress={() => removeStudent(selectedStudent.id)}>
                  <ThemedText style={styles.buttonText}>Remove Student</ThemedText>
                </TouchableOpacity>
                <TouchableOpacity style={[styles.button, styles.closeButton]} onPress={() => setViewStudentModalVisible(false)}>
                  <ThemedText style={[styles.buttonText, { color: WunderGrowColors.primaryDark }]}>Close</ThemedText>
                </TouchableOpacity>
              </>
            )}
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: WunderGrowColors.pastelBg,
  },
  header: {
    padding: 24,
    paddingTop: 60,
    backgroundColor: WunderGrowColors.primary,
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
    shadowColor: WunderGrowColors.primaryDark,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 5,
    zIndex: 10,
  },
  title: {
    color: WunderGrowColors.white,
    marginBottom: 8,
  },
  subtitle: {
    color: WunderGrowColors.pastelLight,
    fontFamily: 'Nunito_600SemiBold',
  },
  scrollContent: {
    padding: 24,
    paddingBottom: 100,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  sectionTitle: {
    color: WunderGrowColors.primaryDark,
  },
  addButton: {
    backgroundColor: WunderGrowColors.primary,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
  },
  addButtonText: {
    color: WunderGrowColors.white,
    fontFamily: 'Nunito_700Bold',
    fontSize: 14,
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 40,
    backgroundColor: WunderGrowColors.cardBg,
    borderRadius: 24,
    borderWidth: 2,
    borderColor: WunderGrowColors.cardBorder,
  },
  emptyStateEmoji: {
    fontSize: 48,
    marginBottom: 16,
  },
  emptyStateText: {
    color: WunderGrowColors.primary,
    fontFamily: 'Nunito_600SemiBold',
    textAlign: 'center',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 16,
  },
  card: {
    width: '47%',
    backgroundColor: WunderGrowColors.cardBg,
    borderRadius: 20,
    padding: 20,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: WunderGrowColors.cardBorder,
    shadowColor: WunderGrowColors.primaryDark,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  cardEmoji: {
    fontSize: 36,
    marginBottom: 12,
  },
  cardTitle: {
    fontSize: 16,
    fontFamily: 'Nunito_700Bold',
    color: WunderGrowColors.primaryDark,
    textAlign: 'center',
    marginBottom: 4,
  },
  cardDesc: {
    fontSize: 14,
    color: WunderGrowColors.primary,
    fontFamily: 'Nunito_600SemiBold',
  },
  modalBg: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalCard: {
    backgroundColor: WunderGrowColors.cardBg,
    borderRadius: 24,
    padding: 24,
    width: '100%',
    borderWidth: 2,
    borderColor: WunderGrowColors.cardBorder,
  },
  modalTitle: {
    color: WunderGrowColors.primaryDark,
    marginBottom: 20,
    textAlign: 'center',
  },
  inputLabel: {
    fontFamily: 'Nunito_600SemiBold',
    color: WunderGrowColors.primaryDark,
    marginBottom: 8,
  },
  inputRow: {
    flexDirection: 'row',
    gap: 12,
    alignItems: 'center',
  },
  input: {
    height: 54,
    borderWidth: 2,
    borderColor: WunderGrowColors.cardBorder,
    borderRadius: 16,
    paddingHorizontal: 16,
    fontFamily: 'Nunito_400Regular',
    backgroundColor: WunderGrowColors.white,
    fontSize: 16,
  },
  regenButton: {
    backgroundColor: WunderGrowColors.pastelLight,
    width: 54,
    height: 54,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: WunderGrowColors.primary,
  },
  button: {
    backgroundColor: WunderGrowColors.primary,
    padding: 16,
    borderRadius: 16,
    alignItems: 'center',
    marginTop: 12,
  },
  closeButton: {
    backgroundColor: 'transparent',
    borderWidth: 2,
    borderColor: WunderGrowColors.cardBorder,
  },
  buttonText: {
    color: WunderGrowColors.white,
    fontFamily: 'Nunito_700Bold',
    fontSize: 16,
  },
  successBox: {
    backgroundColor: WunderGrowColors.pastelLight,
    padding: 20,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: WunderGrowColors.primary,
    marginBottom: 24,
  },
  successLabel: {
    color: WunderGrowColors.primaryDark,
    fontFamily: 'Nunito_700Bold',
    marginBottom: 12,
  },
  successValue: {
    color: WunderGrowColors.primary,
    fontFamily: 'Nunito_600SemiBold',
    fontSize: 16,
    marginBottom: 4,
  },
  statRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: WunderGrowColors.pastelLight,
    paddingBottom: 8,
  },
  statLabel: {
    fontFamily: 'Nunito_600SemiBold',
    color: WunderGrowColors.primary,
  },
  statValue: {
    fontFamily: 'Nunito_700Bold',
    color: WunderGrowColors.primaryDark,
  },
});
