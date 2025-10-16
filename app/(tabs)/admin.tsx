import { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  Modal,
  Alert,
} from 'react-native';
import { supabase, supabaseUrl } from '@/lib/supabase';
import { User, Role, Campus, Building, Tenant } from '@/types/database';
import { Users, Shield, Plus, X, TriangleAlert as AlertTriangle, ChartBar as BarChart3, LogOut, CreditCard as Edit, Trash2 } from 'lucide-react-native';
import Logo from '@/components/Logo';
import { useRouter } from 'expo-router';
import { useAuth } from '@/contexts/AuthContext';

type TabType = 'users' | 'emergency' | 'blacklist' | 'analytics';

export default function AdminScreen() {
  const router = useRouter();
  const { signOut, userProfile, userRole } = useAuth();
  const [activeTab, setActiveTab] = useState<TabType>('users');
  const [loading, setLoading] = useState(true);
  const [modalVisible, setModalVisible] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [editingUserId, setEditingUserId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const [users, setUsers] = useState<any[]>([]);
  const [roles, setRoles] = useState<Role[]>([]);
  const [campuses, setCampuses] = useState<Campus[]>([]);
  const [buildings, setBuildings] = useState<Building[]>([]);
  const [tenants, setTenants] = useState<Tenant[]>([]);
  const [blacklist, setBlacklist] = useState<any[]>([]);
  const [emergencyList, setEmergencyList] = useState<any[]>([]);
  const [analytics, setAnalytics] = useState({
    totalVisitors: 0,
    activeVisitors: 0,
    todayVisitors: 0,
    weeklyVisitors: 0,
    topCompanies: [] as Array<{ company: string; count: number }>,
    peakHours: [] as Array<{ hour: number; count: number }>,
  });

  const [userForm, setUserForm] = useState({
    email: '',
    password: '',
    full_name: '',
    phone: '',
    role_id: '',
    assigned_campus_ids: [] as string[],
    assigned_building_ids: [] as string[],
    tenant_id: '',
  });

  const [blacklistForm, setBlacklistForm] = useState({
    full_name: '',
    email: '',
    phone: '',
    reason: '',
  });

  useEffect(() => {
    fetchData();
  }, [activeTab]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const { data: rolesData } = await supabase.from('roles').select('*');
      if (rolesData) setRoles(rolesData);

      const { data: campusesData } = await supabase.from('campuses').select('*');
      if (campusesData) setCampuses(campusesData);

      const { data: buildingsData } = await supabase.from('buildings').select('*');
      if (buildingsData) setBuildings(buildingsData);

      const { data: tenantsData } = await supabase.from('tenants').select('*');
      if (tenantsData) setTenants(tenantsData);

      if (activeTab === 'users') {
        const { data: usersData } = await supabase
          .from('users')
          .select('*, roles(name, description)');
        if (usersData) setUsers(usersData);
      } else if (activeTab === 'blacklist') {
        const { data: blacklistData } = await supabase
          .from('blacklist')
          .select('*')
          .order('created_at', { ascending: false });
        if (blacklistData) setBlacklist(blacklistData);
      } else if (activeTab === 'emergency') {
        const { data: emergencyData } = await supabase
          .from('visitor_logs')
          .select(`
            *,
            visitors(full_name, phone, from_company),
            campuses(name),
            buildings(name),
            tenants(company_name)
          `)
          .eq('status', 'checked_in');
        if (emergencyData) setEmergencyList(emergencyData);
      } else if (activeTab === 'analytics') {
        await fetchAnalytics();
      }
    } catch (err) {
      console.error('Error fetching data:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchAnalytics = async () => {
    try {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const todayStr = today.toISOString();

      const weekAgo = new Date(today);
      weekAgo.setDate(weekAgo.getDate() - 7);
      const weekAgoStr = weekAgo.toISOString();

      // Total visitors
      const { count: totalCount } = await supabase
        .from('visitor_logs')
        .select('*', { count: 'exact', head: true });

      // Active visitors
      const { count: activeCount } = await supabase
        .from('visitor_logs')
        .select('*', { count: 'exact', head: true })
        .eq('status', 'checked_in');

      // Today's visitors
      const { count: todayCount } = await supabase
        .from('visitor_logs')
        .select('*', { count: 'exact', head: true })
        .gte('check_in_time', todayStr);

      // Weekly visitors
      const { count: weeklyCount } = await supabase
        .from('visitor_logs')
        .select('*', { count: 'exact', head: true })
        .gte('check_in_time', weekAgoStr);

      // Top companies
      const { data: companyData } = await supabase
        .from('visitor_logs')
        .select('visitors(from_company)')
        .gte('check_in_time', weekAgoStr)
        .limit(1000);

      const companyCounts: Record<string, number> = {};
      companyData?.forEach((log: any) => {
        const company = log.visitors?.from_company || 'Unknown';
        companyCounts[company] = (companyCounts[company] || 0) + 1;
      });

      const topCompanies = Object.entries(companyCounts)
        .map(([company, count]) => ({ company, count }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 5);

      // Peak hours
      const { data: hourData } = await supabase
        .from('visitor_logs')
        .select('check_in_time')
        .gte('check_in_time', weekAgoStr)
        .limit(1000);

      const hourCounts: Record<number, number> = {};
      hourData?.forEach((log: any) => {
        const hour = new Date(log.check_in_time).getHours();
        hourCounts[hour] = (hourCounts[hour] || 0) + 1;
      });

      const peakHours = Object.entries(hourCounts)
        .map(([hour, count]) => ({ hour: parseInt(hour), count }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 5);

      setAnalytics({
        totalVisitors: totalCount || 0,
        activeVisitors: activeCount || 0,
        todayVisitors: todayCount || 0,
        weeklyVisitors: weeklyCount || 0,
        topCompanies,
        peakHours,
      });
    } catch (err) {
      console.error('Error fetching analytics:', err);
    }
  };

  const handleCreateUser = async () => {
    if (!userForm.email || !userForm.password || !userForm.full_name || !userForm.role_id) {
      setError('Please fill in all required fields');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        throw new Error('Not authenticated');
      }

      const apiUrl = `${supabaseUrl}/functions/v1/create-user`;

      console.log('Creating user with URL:', apiUrl);

      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${session.access_token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: userForm.email,
          password: userForm.password,
          full_name: userForm.full_name,
          phone: userForm.phone,
          role_id: userForm.role_id,
          assigned_campus_ids: userForm.assigned_campus_ids.length > 0 ? userForm.assigned_campus_ids : null,
          assigned_building_ids: userForm.assigned_building_ids.length > 0 ? userForm.assigned_building_ids : null,
          tenant_id: userForm.tenant_id || null,
        }),
      });

      console.log('Response status:', response.status);
      const result = await response.json();
      console.log('Response data:', result);

      if (!response.ok) {
        throw new Error(result.error || 'Failed to create user');
      }

      setSuccess('User created successfully!');
      setModalVisible(false);
      setUserForm({
        email: '',
        password: '',
        full_name: '',
        phone: '',
        role_id: '',
        assigned_campus_ids: [],
        assigned_building_ids: [],
        tenant_id: '',
      });
      fetchData();
      setTimeout(() => setSuccess(null), 3000);
    } catch (err: any) {
      setError(err.message || 'Failed to create user');
    } finally {
      setLoading(false);
    }
  };

  const handleEditUser = (user: any) => {
    setEditMode(true);
    setEditingUserId(user.id);
    setUserForm({
      email: user.email || '',
      password: '',
      full_name: user.full_name || '',
      phone: user.phone || '',
      role_id: user.role_id || '',
      assigned_campus_ids: user.assigned_campus_ids || [],
      assigned_building_ids: user.assigned_building_ids || [],
      tenant_id: user.tenant_id || '',
    });
    setModalVisible(true);
  };

  const handleUpdateUser = async () => {
    if (!userForm.full_name || !userForm.role_id) {
      setError('Please fill in all required fields');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const updateData: any = {
        full_name: userForm.full_name,
        phone: userForm.phone,
        role_id: userForm.role_id,
        assigned_campus_ids: userForm.assigned_campus_ids.length > 0 ? userForm.assigned_campus_ids : null,
        assigned_building_ids: userForm.assigned_building_ids.length > 0 ? userForm.assigned_building_ids : null,
        tenant_id: userForm.tenant_id || null,
      };

      const { error: updateError } = await supabase
        .from('users')
        .update(updateData)
        .eq('id', editingUserId);

      if (updateError) throw updateError;

      setSuccess('User updated successfully!');
      setModalVisible(false);
      setEditMode(false);
      setEditingUserId(null);
      setUserForm({
        email: '',
        password: '',
        full_name: '',
        phone: '',
        role_id: '',
        assigned_campus_ids: [],
        assigned_building_ids: [],
        tenant_id: '',
      });
      fetchData();
      setTimeout(() => setSuccess(null), 3000);
    } catch (err: any) {
      setError(err.message || 'Failed to update user');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteUser = (userId: string) => {
    Alert.alert(
      'Delete User',
      'Are you sure you want to delete this user? This action cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              const { error: deleteError } = await supabase
                .from('users')
                .delete()
                .eq('id', userId);

              if (deleteError) throw deleteError;

              setSuccess('User deleted successfully!');
              fetchData();
              setTimeout(() => setSuccess(null), 3000);
            } catch (err: any) {
              setError(err.message || 'Failed to delete user');
            }
          },
        },
      ]
    );
  };

  const handleAddToBlacklist = async () => {
    if (!blacklistForm.full_name || !blacklistForm.reason) {
      setError('Name and reason are required');
      return;
    }

    try {
      const phoneToSave = blacklistForm.phone
        ? (blacklistForm.phone.startsWith('+91') ? blacklistForm.phone : `+91${blacklistForm.phone}`)
        : null;

      const { error: insertError } = await supabase.from('blacklist').insert({
        full_name: blacklistForm.full_name,
        email: blacklistForm.email,
        phone: phoneToSave,
        reason: blacklistForm.reason,
      });

      if (insertError) throw insertError;

      setSuccess('Added to blacklist successfully!');
      setModalVisible(false);
      setBlacklistForm({ full_name: '', email: '', phone: '', reason: '' });
      fetchData();
      setTimeout(() => setSuccess(null), 3000);
    } catch (err: any) {
      setError(err.message || 'Failed to add to blacklist');
    }
  };

  const exportEmergencyList = () => {
    console.log('Emergency list export:', emergencyList);
    Alert.alert('Emergency List', `${emergencyList.length} visitors currently on-site`);
  };

  const handleLogout = async () => {
    try {
      await signOut();
      router.replace('/(auth)/login');
    } catch (err: any) {
      Alert.alert('Logout Error', err.message || 'Failed to logout');
    }
  };

  const renderUsers = () => (
    <View style={styles.listContainer}>
      {users.map((user: any) => (
        <View key={user.id} style={styles.card}>
          <View style={styles.cardHeader}>
            <Users size={24} color="#2563eb" />
            <View style={styles.cardContent}>
              <Text style={styles.cardTitle}>{user.full_name}</Text>
              <Text style={styles.cardSubtitle}>{user.email}</Text>
              <Text style={styles.cardRole}>{user.roles?.description || 'Unknown Role'}</Text>
            </View>
          </View>
          {userRole?.name === 'super_admin' && (
            <View style={styles.cardActions}>
              <TouchableOpacity
                style={styles.editButton}
                onPress={() => handleEditUser(user)}>
                <Edit size={18} color="#FF9A6C" />
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.deleteButton}
                onPress={() => handleDeleteUser(user.id)}>
                <Trash2 size={18} color="#ef4444" />
              </TouchableOpacity>
            </View>
          )}
        </View>
      ))}
    </View>
  );

  const renderEmergency = () => (
    <View style={styles.emergencyContainer}>
      <View style={styles.emergencyHeader}>
        <Text style={styles.emergencyTitle}>Current Visitors On-Site</Text>
        <TouchableOpacity style={styles.exportButton} onPress={exportEmergencyList}>
          <Text style={styles.exportButtonText}>Export List</Text>
        </TouchableOpacity>
      </View>
      <Text style={styles.emergencyCount}>
        Total: {emergencyList.length} visitors
      </Text>
      <ScrollView style={styles.emergencyList}>
        {emergencyList.map((log: any) => (
          <View key={log.id} style={styles.emergencyCard}>
            <Text style={styles.emergencyName}>{log.visitors?.full_name}</Text>
            <Text style={styles.emergencyDetail}>
              Phone: {log.visitors?.phone}
            </Text>
            <Text style={styles.emergencyDetail}>
              Location: {log.campuses?.name} - {log.buildings?.name}
            </Text>
            <Text style={styles.emergencyDetail}>
              Visiting: {log.tenants?.company_name}
            </Text>
          </View>
        ))}
      </ScrollView>
    </View>
  );

  const handleUnblockVisitor = async (blacklistId: string, visitorName: string) => {
    try {
      const { error } = await supabase
        .from('blacklist')
        .delete()
        .eq('id', blacklistId);

      if (error) throw error;

      setSuccess(`${visitorName} has been removed from blacklist`);
      fetchData();
    } catch (err: any) {
      setError(err.message || 'Failed to remove from blacklist');
    }
  };

  const renderBlacklist = () => (
    <View style={styles.listContainer}>
      {blacklist.map((item: any) => (
        <View key={item.id} style={styles.blacklistCard}>
          <AlertTriangle size={24} color="#ef4444" />
          <View style={styles.cardContent}>
            <Text style={styles.cardTitle}>{item.full_name}</Text>
            {item.phone && <Text style={styles.cardSubtitle}>Phone: {item.phone}</Text>}
            {item.email && <Text style={styles.cardSubtitle}>Email: {item.email}</Text>}
            <Text style={styles.blacklistReason}>Reason: {item.reason}</Text>
            <Text style={styles.blacklistDate}>
              Added: {new Date(item.created_at).toLocaleDateString()}
            </Text>
          </View>
          <TouchableOpacity
            style={styles.unblockButton}
            onPress={() => handleUnblockVisitor(item.id, item.full_name)}
          >
            <Text style={styles.unblockButtonText}>Unblock</Text>
          </TouchableOpacity>
        </View>
      ))}
    </View>
  );

  const renderAnalytics = () => (
    <ScrollView style={styles.analyticsContainer}>
      <Text style={styles.sectionTitle}>Analytics Dashboard</Text>

      {/* Stats Cards */}
      <View style={styles.statsGrid}>
        <View style={[styles.statCard, { backgroundColor: '#3B82F6' }]}>
          <Text style={styles.statValue}>{analytics.totalVisitors}</Text>
          <Text style={styles.statLabel}>Total Visitors</Text>
        </View>
        <View style={[styles.statCard, { backgroundColor: '#10B981' }]}>
          <Text style={styles.statValue}>{analytics.activeVisitors}</Text>
          <Text style={styles.statLabel}>Currently In</Text>
        </View>
        <View style={[styles.statCard, { backgroundColor: '#F59E0B' }]}>
          <Text style={styles.statValue}>{analytics.todayVisitors}</Text>
          <Text style={styles.statLabel}>Today's Visitors</Text>
        </View>
        <View style={[styles.statCard, { backgroundColor: '#8B5CF6' }]}>
          <Text style={styles.statValue}>{analytics.weeklyVisitors}</Text>
          <Text style={styles.statLabel}>This Week</Text>
        </View>
      </View>

      {/* Top Companies */}
      {analytics.topCompanies.length > 0 && (
        <View style={styles.chartSection}>
          <Text style={styles.chartTitle}>Top Companies (Last 7 Days)</Text>
          {analytics.topCompanies.map((item, index) => (
            <View key={index} style={styles.barItem}>
              <Text style={styles.barLabel}>{item.company}</Text>
              <View style={styles.barContainer}>
                <View
                  style={[
                    styles.bar,
                    {
                      width: `${(item.count / analytics.topCompanies[0].count) * 100}%`,
                      backgroundColor: '#3B82F6',
                    },
                  ]}
                />
                <Text style={styles.barValue}>{item.count}</Text>
              </View>
            </View>
          ))}
        </View>
      )}

      {/* Peak Hours */}
      {analytics.peakHours.length > 0 && (
        <View style={styles.chartSection}>
          <Text style={styles.chartTitle}>Peak Check-In Hours</Text>
          {analytics.peakHours.map((item, index) => (
            <View key={index} style={styles.barItem}>
              <Text style={styles.barLabel}>
                {item.hour}:00 - {item.hour + 1}:00
              </Text>
              <View style={styles.barContainer}>
                <View
                  style={[
                    styles.bar,
                    {
                      width: `${(item.count / analytics.peakHours[0].count) * 100}%`,
                      backgroundColor: '#10B981',
                    },
                  ]}
                />
                <Text style={styles.barValue}>{item.count} visits</Text>
              </View>
            </View>
          ))}
        </View>
      )}
    </ScrollView>
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Logo size={50} />
          <View>
            <Text style={styles.title}>Admin</Text>
            {userProfile && (
              <Text style={styles.userInfo}>{userProfile.full_name}</Text>
            )}
          </View>
        </View>
        <View style={styles.headerActions}>
          {(activeTab === 'users' || activeTab === 'blacklist') && (
            <TouchableOpacity style={styles.addButton} onPress={() => setModalVisible(true)}>
              <Plus size={20} color="#fff" />
            </TouchableOpacity>
          )}
          <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
            <LogOut size={20} color="#ef4444" />
          </TouchableOpacity>
        </View>
      </View>

      {success && (
        <View style={styles.successContainer}>
          <Text style={styles.successText}>{success}</Text>
        </View>
      )}

      <View style={styles.tabs}>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'users' && styles.tabActive]}
          onPress={() => setActiveTab('users')}
        >
          <Text style={[styles.tabText, activeTab === 'users' && styles.tabTextActive]}>
            Users
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'emergency' && styles.tabActive]}
          onPress={() => setActiveTab('emergency')}
        >
          <Text style={[styles.tabText, activeTab === 'emergency' && styles.tabTextActive]}>
            Emergency
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'blacklist' && styles.tabActive]}
          onPress={() => setActiveTab('blacklist')}
        >
          <Text style={[styles.tabText, activeTab === 'blacklist' && styles.tabTextActive]}>
            Blacklist
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'analytics' && styles.tabActive]}
          onPress={() => setActiveTab('analytics')}
        >
          <Text style={[styles.tabText, activeTab === 'analytics' && styles.tabTextActive]}>
            Analytics
          </Text>
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.content}>
        {loading ? (
          <ActivityIndicator size="large" color="#2563eb" style={{ marginTop: 40 }} />
        ) : (
          <>
            {activeTab === 'users' && renderUsers()}
            {activeTab === 'emergency' && renderEmergency()}
            {activeTab === 'blacklist' && renderBlacklist()}
            {activeTab === 'analytics' && renderAnalytics()}
          </>
        )}
      </ScrollView>

      <Modal visible={modalVisible} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                {activeTab === 'users'
                  ? (editMode ? 'Edit User' : 'Create New User')
                  : 'Add to Blacklist'}
              </Text>
              <TouchableOpacity onPress={() => {
                setModalVisible(false);
                setEditMode(false);
                setEditingUserId(null);
              }}>
                <X size={24} color="#64748b" />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalForm}>
              {error && (
                <View style={styles.errorContainer}>
                  <Text style={styles.errorText}>{error}</Text>
                </View>
              )}

              {activeTab === 'users' && (
                <>
                  <View style={styles.inputContainer}>
                    <Text style={styles.label}>Full Name *</Text>
                    <TextInput
                      style={styles.input}
                      value={userForm.full_name}
                      onChangeText={(text) => setUserForm({ ...userForm, full_name: text })}
                      placeholder="Enter full name"
                    />
                  </View>
                  {!editMode && (
                    <>
                      <View style={styles.inputContainer}>
                        <Text style={styles.label}>Email *</Text>
                        <TextInput
                          style={styles.input}
                          value={userForm.email}
                          onChangeText={(text) => setUserForm({ ...userForm, email: text })}
                          placeholder="Enter email"
                          keyboardType="email-address"
                          autoCapitalize="none"
                        />
                      </View>
                      <View style={styles.inputContainer}>
                        <Text style={styles.label}>Password *</Text>
                        <TextInput
                          style={styles.input}
                          value={userForm.password}
                          onChangeText={(text) => setUserForm({ ...userForm, password: text })}
                          placeholder="Enter password"
                          secureTextEntry
                        />
                      </View>
                    </>
                  )}
                  <View style={styles.inputContainer}>
                    <Text style={styles.label}>Phone</Text>
                    <TextInput
                      style={styles.input}
                      value={userForm.phone}
                      onChangeText={(text) => setUserForm({ ...userForm, phone: text })}
                      placeholder="Enter phone number"
                      keyboardType="phone-pad"
                    />
                  </View>
                  <View style={styles.inputContainer}>
                    <Text style={styles.label}>Role *</Text>
                    <View style={styles.pickerContainer}>
                      {roles.map((role) => (
                        <TouchableOpacity
                          key={role.id}
                          style={[
                            styles.pickerOption,
                            userForm.role_id === role.id && styles.pickerOptionSelected,
                          ]}
                          onPress={() => setUserForm({ ...userForm, role_id: role.id })}
                        >
                          <Text
                            style={[
                              styles.pickerOptionText,
                              userForm.role_id === role.id && styles.pickerOptionTextSelected,
                            ]}
                          >
                            {role.description}
                          </Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                  </View>

                  <View style={styles.inputContainer}>
                    <Text style={styles.label}>Assigned Campuses</Text>
                    <View style={styles.pickerContainer}>
                      {campuses.map((campus) => (
                        <TouchableOpacity
                          key={campus.id}
                          style={[
                            styles.pickerOption,
                            userForm.assigned_campus_ids.includes(campus.id) && styles.pickerOptionSelected,
                          ]}
                          onPress={() => {
                            const isSelected = userForm.assigned_campus_ids.includes(campus.id);
                            let newCampuses: string[];
                            let newBuildings: string[];

                            if (isSelected) {
                              newCampuses = userForm.assigned_campus_ids.filter(id => id !== campus.id);
                              const campusBuildings = buildings.filter(b => b.campus_id === campus.id).map(b => b.id);
                              newBuildings = userForm.assigned_building_ids.filter(id => !campusBuildings.includes(id));
                            } else {
                              newCampuses = [...userForm.assigned_campus_ids, campus.id];
                              const campusBuildings = buildings.filter(b => b.campus_id === campus.id).map(b => b.id);
                              newBuildings = [...new Set([...userForm.assigned_building_ids, ...campusBuildings])];
                            }

                            setUserForm({
                              ...userForm,
                              assigned_campus_ids: newCampuses,
                              assigned_building_ids: newBuildings
                            });
                          }}
                        >
                          <Text
                            style={[
                              styles.pickerOptionText,
                              userForm.assigned_campus_ids.includes(campus.id) && styles.pickerOptionTextSelected,
                            ]}
                          >
                            {campus.name}
                          </Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                  </View>

                  <View style={styles.inputContainer}>
                    <Text style={styles.label}>Assigned Buildings</Text>
                    <View style={styles.pickerContainer}>
                      {buildings
                        .filter(building =>
                          userForm.assigned_campus_ids.length === 0 ||
                          userForm.assigned_campus_ids.includes(building.campus_id)
                        )
                        .map((building) => (
                        <TouchableOpacity
                          key={building.id}
                          style={[
                            styles.pickerOption,
                            userForm.assigned_building_ids.includes(building.id) && styles.pickerOptionSelected,
                          ]}
                          onPress={() => {
                            const isSelected = userForm.assigned_building_ids.includes(building.id);
                            let newBuildings: string[];
                            let newCampuses: string[];

                            if (isSelected) {
                              newBuildings = userForm.assigned_building_ids.filter(id => id !== building.id);
                              newCampuses = userForm.assigned_campus_ids;
                            } else {
                              newBuildings = [...userForm.assigned_building_ids, building.id];
                              if (!userForm.assigned_campus_ids.includes(building.campus_id)) {
                                newCampuses = [...userForm.assigned_campus_ids, building.campus_id];
                              } else {
                                newCampuses = userForm.assigned_campus_ids;
                              }
                            }

                            setUserForm({
                              ...userForm,
                              assigned_campus_ids: newCampuses,
                              assigned_building_ids: newBuildings
                            });
                          }}
                        >
                          <Text
                            style={[
                              styles.pickerOptionText,
                              userForm.assigned_building_ids.includes(building.id) && styles.pickerOptionTextSelected,
                            ]}
                          >
                            {building.name}
                          </Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                  </View>

                  <View style={styles.inputContainer}>
                    <Text style={styles.label}>Tenant (Optional - for Tenant Admin only)</Text>
                    <View style={styles.pickerContainer}>
                      <TouchableOpacity
                        style={[
                          styles.pickerOption,
                          !userForm.tenant_id && styles.pickerOptionSelected,
                        ]}
                        onPress={() => setUserForm({ ...userForm, tenant_id: '' })}
                      >
                        <Text
                          style={[
                            styles.pickerOptionText,
                            !userForm.tenant_id && styles.pickerOptionTextSelected,
                          ]}
                        >
                          None - Access All Tenants
                        </Text>
                      </TouchableOpacity>
                      {tenants
                        .filter(tenant =>
                          userForm.assigned_building_ids.length === 0 ||
                          userForm.assigned_building_ids.includes(tenant.building_id)
                        )
                        .map((tenant) => (
                        <TouchableOpacity
                          key={tenant.id}
                          style={[
                            styles.pickerOption,
                            userForm.tenant_id === tenant.id && styles.pickerOptionSelected,
                          ]}
                          onPress={() => setUserForm({ ...userForm, tenant_id: tenant.id })}
                        >
                          <Text
                            style={[
                              styles.pickerOptionText,
                              userForm.tenant_id === tenant.id && styles.pickerOptionTextSelected,
                            ]}
                          >
                            {tenant.company_name}
                          </Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                  </View>
                </>
              )}

              {activeTab === 'blacklist' && (
                <>
                  <View style={styles.inputContainer}>
                    <Text style={styles.label}>Full Name *</Text>
                    <TextInput
                      style={styles.input}
                      value={blacklistForm.full_name}
                      onChangeText={(text) =>
                        setBlacklistForm({ ...blacklistForm, full_name: text })
                      }
                      placeholder="Enter full name"
                    />
                  </View>
                  <View style={styles.inputContainer}>
                    <Text style={styles.label}>Email</Text>
                    <TextInput
                      style={styles.input}
                      value={blacklistForm.email}
                      onChangeText={(text) =>
                        setBlacklistForm({ ...blacklistForm, email: text })
                      }
                      placeholder="Enter email"
                      keyboardType="email-address"
                    />
                  </View>
                  <View style={styles.inputContainer}>
                    <Text style={styles.label}>Phone</Text>
                    <TextInput
                      style={styles.input}
                      value={blacklistForm.phone}
                      onChangeText={(text) =>
                        setBlacklistForm({ ...blacklistForm, phone: text })
                      }
                      placeholder="Enter phone number"
                      keyboardType="phone-pad"
                    />
                  </View>
                  <View style={styles.inputContainer}>
                    <Text style={styles.label}>Reason *</Text>
                    <TextInput
                      style={[styles.input, styles.textArea]}
                      value={blacklistForm.reason}
                      onChangeText={(text) =>
                        setBlacklistForm({ ...blacklistForm, reason: text })
                      }
                      placeholder="Enter reason for blacklisting"
                      multiline
                      numberOfLines={3}
                    />
                  </View>
                </>
              )}
            </ScrollView>

            <View style={styles.modalFooter}>
              <TouchableOpacity
                style={styles.cancelButton}
                onPress={() => setModalVisible(false)}
              >
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.saveButton}
                onPress={
                  activeTab === 'users'
                    ? (editMode ? handleUpdateUser : handleCreateUser)
                    : handleAddToBlacklist
                }
              >
                <Text style={styles.saveButtonText}>
                  {activeTab === 'users' && editMode ? 'Update' : 'Save'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 24,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E5E5',
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  headerLogo: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#FF7A5C',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerLogoText: {
    fontSize: 24,
    fontFamily: 'Playfair-Bold',
    color: '#FFFFFF',
    letterSpacing: 0.5,
  },
  title: {
    fontSize: 26,
    fontFamily: 'Oswald-Bold',
    color: '#171717',
    letterSpacing: 0.3,
  },
  userInfo: {
    fontSize: 13,
    fontFamily: 'Montserrat-Regular',
    color: '#FF7A5C',
    marginTop: 4,
  },
  headerActions: {
    flexDirection: 'row',
    gap: 12,
    alignItems: 'center',
  },
  addButton: {
    backgroundColor: '#FF7A5C',
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#171717',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  logoutButton: {
    backgroundColor: '#FFF5F5',
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#FFD4D4',
  },
  tabs: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E5E5',
  },
  tab: {
    flex: 1,
    paddingVertical: 18,
    alignItems: 'center',
    borderBottomWidth: 2.5,
    borderBottomColor: 'transparent',
  },
  tabActive: {
    borderBottomColor: '#FF7A5C',
  },
  tabText: {
    fontSize: 12,
    fontFamily: 'Montserrat-SemiBold',
    color: '#A3A3A3',
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
  tabTextActive: {
    color: '#171717',
  },
  content: {
    flex: 1,
  },
  listContainer: {
    padding: 20,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 18,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: '#E5E5E5',
    shadowColor: '#171717',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
    flexDirection: 'row',
    alignItems: 'center',
  },
  blacklistCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 18,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: '#FFD4D4',
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 14,
    shadowColor: '#C44545',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 2,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 14,
    flex: 1,
  },
  cardContent: {
    flex: 1,
  },
  cardActions: {
    flexDirection: 'row',
    gap: 8,
    marginLeft: 8,
  },
  editButton: {
    backgroundColor: '#FFF7ED',
    width: 36,
    height: 36,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#FED7AA',
  },
  deleteButton: {
    backgroundColor: '#FEF2F2',
    width: 36,
    height: 36,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#FECACA',
  },
  cardTitle: {
    fontSize: 16,
    fontFamily: 'Montserrat-SemiBold',
    color: '#171717',
  },
  cardSubtitle: {
    fontSize: 14,
    fontFamily: 'Montserrat-Regular',
    color: '#FF7A5C',
    marginTop: 6,
  },
  cardRole: {
    fontSize: 12,
    fontFamily: 'Montserrat-SemiBold',
    color: '#FF7A5C',
    marginTop: 6,
    letterSpacing: 0.5,
  },
  blacklistReason: {
    fontSize: 13,
    fontFamily: 'Montserrat-Regular',
    color: '#C44545',
    marginTop: 10,
    fontStyle: 'italic',
  },
  blacklistDate: {
    fontSize: 11,
    fontFamily: 'Montserrat-Regular',
    color: '#64748b',
    marginTop: 6,
  },
  unblockButton: {
    backgroundColor: '#22c55e',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
    alignSelf: 'flex-start',
  },
  unblockButtonText: {
    fontSize: 13,
    fontFamily: 'Montserrat-SemiBold',
    color: '#FFFFFF',
  },
  emergencyContainer: {
    padding: 20,
  },
  emergencyHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  emergencyTitle: {
    fontSize: 20,
    fontFamily: 'Playfair-SemiBold',
    color: '#171717',
  },
  exportButton: {
    backgroundColor: '#FF7A5C',
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 10,
    shadowColor: '#171717',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  exportButtonText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontFamily: 'Montserrat-SemiBold',
    letterSpacing: 0.5,
  },
  emergencyCount: {
    fontSize: 15,
    fontFamily: 'Montserrat-SemiBold',
    color: '#C44545',
    marginBottom: 18,
  },
  emergencyList: {
    maxHeight: 500,
  },
  emergencyCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 18,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: '#E5E5E5',
    shadowColor: '#171717',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  emergencyName: {
    fontSize: 16,
    fontFamily: 'Montserrat-SemiBold',
    color: '#171717',
    marginBottom: 10,
  },
  emergencyDetail: {
    fontSize: 14,
    fontFamily: 'Montserrat-Regular',
    color: '#FF7A5C',
    marginBottom: 6,
  },
  analyticsContainer: {
    padding: 20,
  },
  sectionTitle: {
    fontSize: 24,
    fontFamily: 'Poppins-Bold',
    color: '#0F172A',
    marginBottom: 20,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 24,
  },
  statCard: {
    flex: 1,
    minWidth: '45%',
    padding: 20,
    borderRadius: 16,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  statValue: {
    fontSize: 32,
    fontFamily: 'Poppins-Bold',
    color: '#FFFFFF',
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 13,
    fontFamily: 'Montserrat-Medium',
    color: '#FFFFFF',
    opacity: 0.9,
  },
  chartSection: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 20,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  chartTitle: {
    fontSize: 18,
    fontFamily: 'Poppins-SemiBold',
    color: '#0F172A',
    marginBottom: 16,
  },
  barItem: {
    marginBottom: 16,
  },
  barLabel: {
    fontSize: 14,
    fontFamily: 'Montserrat-Medium',
    color: '#475569',
    marginBottom: 6,
  },
  barContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  bar: {
    height: 32,
    borderRadius: 6,
    justifyContent: 'center',
    minWidth: 40,
  },
  barValue: {
    fontSize: 13,
    fontFamily: 'Montserrat-SemiBold',
    color: '#0F172A',
  },
  successContainer: {
    backgroundColor: '#F0FAF3',
    padding: 14,
    marginHorizontal: 20,
    marginTop: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#D4F4DD',
  },
  successText: {
    color: '#2D6A3F',
    fontSize: 13,
    fontFamily: 'Montserrat-Medium',
    textAlign: 'center',
  },
  errorContainer: {
    backgroundColor: '#FFF5F5',
    borderRadius: 12,
    padding: 14,
    marginBottom: 18,
    borderWidth: 1,
    borderColor: '#FFD4D4',
  },
  errorText: {
    color: '#C44545',
    fontSize: 13,
    fontFamily: 'Montserrat-Medium',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(44, 40, 38, 0.6)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '90%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 24,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E5E5',
  },
  modalTitle: {
    fontSize: 22,
    fontFamily: 'Playfair-SemiBold',
    color: '#171717',
    letterSpacing: 0.3,
  },
  modalForm: {
    padding: 24,
  },
  inputContainer: {
    marginBottom: 20,
  },
  label: {
    fontSize: 12,
    fontFamily: 'Montserrat-SemiBold',
    color: '#525252',
    marginBottom: 10,
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
  input: {
    backgroundColor: '#FAFAFA',
    borderWidth: 1.5,
    borderColor: '#E5E5E5',
    borderRadius: 12,
    padding: 14,
    fontSize: 15,
    fontFamily: 'Montserrat-Regular',
    color: '#171717',
  },
  textArea: {
    minHeight: 90,
    textAlignVertical: 'top',
  },
  pickerContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  pickerOption: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#E5E5E5',
    borderRadius: 10,
    paddingHorizontal: 18,
    paddingVertical: 12,
  },
  pickerOptionSelected: {
    backgroundColor: '#FF7A5C',
    borderColor: '#FF7A5C',
  },
  pickerOptionText: {
    fontSize: 14,
    fontFamily: 'Montserrat-Medium',
    color: '#171717',
    fontWeight: '500',
  },
  pickerOptionTextSelected: {
    color: '#FFFFFF',
  },
  modalFooter: {
    flexDirection: 'row',
    padding: 24,
    gap: 14,
    borderTopWidth: 1,
    borderTopColor: '#E5E5E5',
  },
  cancelButton: {
    flex: 1,
    padding: 16,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: '#E5E5E5',
    backgroundColor: '#FAFAFA',
    alignItems: 'center',
  },
  cancelButtonText: {
    fontSize: 15,
    fontFamily: 'Montserrat-SemiBold',
    color: '#FF7A5C',
    letterSpacing: 0.5,
  },
  saveButton: {
    flex: 1,
    padding: 16,
    borderRadius: 12,
    backgroundColor: '#FF7A5C',
    alignItems: 'center',
    shadowColor: '#171717',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 6,
    elevation: 3,
  },
  saveButtonText: {
    fontSize: 15,
    fontFamily: 'Montserrat-SemiBold',
    color: '#FFFFFF',
    letterSpacing: 0.5,
  },
});
