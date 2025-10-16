import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator, RefreshControl } from 'react-native';
import { Users, Calendar, Clock, TriangleAlert as AlertTriangle, UserPlus, LogIn, Shield, CircleCheck as CheckCircle, Circle as XCircle, Database, LogOut } from 'lucide-react-native';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/contexts/AuthContext';
import Logo from '@/components/Logo';

export default function Dashboard() {
  const router = useRouter();
  const { user, signOut } = useAuth();
  const [dbConnected, setDbConnected] = useState<boolean | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [stats, setStats] = useState({
    campuses: 0,
    buildings: 0,
    tenants: 0,
    visitorsToday: 0,
    currentlyIn: 0,
    appointments: 0,
    overdue: 0,
  });
  const [weeklyData, setWeeklyData] = useState<Array<{ date: string; count: number }>>([]);
  const [tenantData, setTenantData] = useState<Array<{ name: string; count: number }>>([]);
  const [hourlyData, setHourlyData] = useState<Array<{ hour: number; count: number }>>([]);

  useEffect(() => {
    loadDashboardData();
  }, []);

  async function loadDashboardData() {
    try {
      const today = new Date().toISOString().split('T')[0];
      const now = new Date().toISOString();

      const [campusesRes, buildingsRes, tenantsRes, visitorsRes, activeRes, appointmentsRes, overdueRes] = await Promise.all([
        supabase.from('campuses').select('*', { count: 'exact', head: true }),
        supabase.from('buildings').select('*', { count: 'exact', head: true }),
        supabase.from('tenants').select('*', { count: 'exact', head: true }),
        supabase.from('visitor_logs').select('*', { count: 'exact', head: true }).gte('check_in_time', today),
        supabase.from('visitor_logs').select('*', { count: 'exact', head: true }).eq('status', 'checked_in'),
        supabase.from('visitors').select('*', { count: 'exact', head: true }).eq('is_pre_registered', true).gte('visit_date', today),
        supabase.from('visitor_logs').select('*', { count: 'exact', head: true }).eq('status', 'checked_in').lt('pass_validity', now),
      ]);

      setStats({
        campuses: campusesRes.count || 0,
        buildings: buildingsRes.count || 0,
        tenants: tenantsRes.count || 0,
        visitorsToday: visitorsRes.count || 0,
        currentlyIn: activeRes.count || 0,
        appointments: appointmentsRes.count || 0,
        overdue: overdueRes.count || 0,
      });

      setDbConnected(true);

      // Fetch weekly data (last 7 days)
      await fetchWeeklyData();

      // Fetch tenant data
      await fetchTenantData();

      // Fetch hourly data for today
      await fetchHourlyData();
    } catch (error) {
      console.error('Database connection error:', error);
      setDbConnected(false);
    }
  }

  async function fetchWeeklyData() {
    try {
      const last7Days = [];
      for (let i = 6; i >= 0; i--) {
        const date = new Date();
        date.setDate(date.getDate() - i);
        const dateStr = date.toISOString().split('T')[0];
        last7Days.push(dateStr);
      }

      const { data, error } = await supabase
        .from('visitor_logs')
        .select('check_in_time')
        .gte('check_in_time', last7Days[0]);

      if (error) throw error;

      const counts = last7Days.map(date => {
        const count = (data || []).filter(log =>
          log.check_in_time.startsWith(date)
        ).length;
        return {
          date: new Date(date).toLocaleDateString('en-US', { weekday: 'short' }),
          count
        };
      });

      setWeeklyData(counts);
    } catch (error) {
      console.error('Error fetching weekly data:', error);
    }
  }

  async function fetchTenantData() {
    try {
      const { data, error } = await supabase
        .from('visitor_logs')
        .select('tenant_id, tenants(company_name)')
        .not('tenant_id', 'is', null);

      if (error) throw error;

      const tenantCounts: { [key: string]: number } = {};
      (data || []).forEach(log => {
        if (log.tenants && 'company_name' in log.tenants) {
          const name = String(log.tenants.company_name);
          tenantCounts[name] = (tenantCounts[name] || 0) + 1;
        }
      });

      const tenantArray = Object.entries(tenantCounts)
        .map(([name, count]) => ({ name, count }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 5);

      setTenantData(tenantArray);
    } catch (error) {
      console.error('Error fetching tenant data:', error);
    }
  }

  async function fetchHourlyData() {
    try {
      const today = new Date().toISOString().split('T')[0];
      const { data, error } = await supabase
        .from('visitor_logs')
        .select('check_in_time')
        .gte('check_in_time', today);

      if (error) throw error;

      const hourlyCounts = new Array(24).fill(0);
      (data || []).forEach(log => {
        const hour = new Date(log.check_in_time).getHours();
        hourlyCounts[hour]++;
      });

      const hourlyArray = hourlyCounts
        .map((count, hour) => ({ hour, count }))
        .filter(item => item.count > 0);

      setHourlyData(hourlyArray);
    } catch (error) {
      console.error('Error fetching hourly data:', error);
    }
  }

  const handleRefresh = async () => {
    setRefreshing(true);
    await loadDashboardData();
    setRefreshing(false);
  };

  const handleLogout = async () => {
    await signOut();
    router.replace('/(auth)/login');
  };

  return (
    <ScrollView
      style={styles.container}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
      }>
      <View style={styles.header}>
        <View style={styles.headerContent}>
          <View style={styles.headerLeft}>
            <Logo size={40} />
          </View>
          <View style={styles.headerCenter}>
            <Text style={styles.title}>DASHBOARD</Text>
          </View>
          <View style={styles.headerRight}>
            {user && (
              <View style={styles.userSection}>
                <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
                  <LogOut size={18} color="#FFFFFF" />
                </TouchableOpacity>
                <Text style={styles.username}>{user.email?.split('@')[0] || 'User'}</Text>
              </View>
            )}
          </View>
        </View>
      </View>

      {/* Stats Cards */}
      <View style={styles.statsContainer}>
        <View style={styles.statCard}>
          <View style={styles.statIcon}>
            <Users size={24} color="#FF7A5C" />
          </View>
          <Text style={styles.statValue}>{stats.visitorsToday}</Text>
          <Text style={styles.statLabel}>Visitors Today</Text>
        </View>

        <View style={styles.statCard}>
          <View style={styles.statIcon}>
            <Clock size={24} color="#FF8A7A" />
          </View>
          <Text style={styles.statValue}>{stats.currentlyIn}</Text>
          <Text style={styles.statLabel}>Currently In</Text>
        </View>

        <View style={styles.statCard}>
          <View style={styles.statIcon}>
            <Calendar size={24} color="#FF9A6C" />
          </View>
          <Text style={styles.statValue}>{stats.appointments}</Text>
          <Text style={styles.statLabel}>Appointments</Text>
        </View>

        <View style={styles.statCard}>
          <View style={styles.statIcon}>
            <AlertTriangle size={24} color="#EF4444" />
          </View>
          <Text style={styles.statValue}>{stats.overdue}</Text>
          <Text style={styles.statLabel}>Overdue</Text>
        </View>
      </View>

      {/* Quick Actions */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Quick Actions</Text>
        <View style={styles.actionsGrid}>
          <TouchableOpacity
            style={[styles.actionCard, { backgroundColor: '#FFF5F3' }]}
            onPress={() => router.push('/(tabs)/pre-register')}>
            <UserPlus size={32} color="#FF7A5C" />
            <Text style={styles.actionText}>Pre-Register</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.actionCard, { backgroundColor: '#FFE8E3' }]}
            onPress={() => router.push('/(tabs)/check-in')}>
            <LogIn size={32} color="#E85D3E" />
            <Text style={styles.actionText}>Check-In</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.actionCard, { backgroundColor: '#FFD1C7' }]}
            onPress={() => router.push('/(tabs)/admin')}>
            <Shield size={32} color="#C74428" />
            <Text style={styles.actionText}>Admin</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Analytics Section */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Analytics</Text>

        {/* Weekly Visitor Traffic */}
        <View style={styles.chartCard}>
          <Text style={styles.chartTitle}>Weekly Visitor Traffic</Text>
          <Text style={styles.chartSubtitle}>Last 7 days</Text>
          <View style={styles.barChart}>
            {weeklyData.map((item, index) => {
              const maxCount = Math.max(...weeklyData.map(d => d.count), 1);
              const maxHeight = 120;
              const height = (item.count / maxCount) * maxHeight;
              return (
                <View key={index} style={styles.barContainer}>
                  <View style={styles.barWrapper}>
                    <View style={[styles.bar, { height: Math.max(height, 4) }]} />
                  </View>
                  <Text style={styles.barValue}>{item.count}</Text>
                  <Text style={styles.barLabel}>{item.date}</Text>
                </View>
              );
            })}
          </View>
        </View>

        {/* Visitors by Tenant */}
        <View style={styles.chartCard}>
          <Text style={styles.chartTitle}>Visitors by Tenant</Text>
          <Text style={styles.chartSubtitle}>Top 5 tenants</Text>
          {tenantData.length > 0 ? (
            <View style={styles.listChart}>
              {tenantData.map((item, index) => {
                const maxCount = Math.max(...tenantData.map(d => d.count), 1);
                const width = (item.count / maxCount) * 100;
                return (
                  <View key={index} style={styles.listItem}>
                    <Text style={styles.listLabel}>{item.name}</Text>
                    <View style={styles.listBarContainer}>
                      <View style={[styles.listBar, { width: `${width}%` }]} />
                      <Text style={styles.listValue}>{item.count}</Text>
                    </View>
                  </View>
                );
              })}
            </View>
          ) : (
            <Text style={styles.emptyChartText}>No tenant data available</Text>
          )}
        </View>

        {/* Busiest Hours */}
        <View style={styles.chartCard}>
          <Text style={styles.chartTitle}>Busiest Hours (Today)</Text>
          <Text style={styles.chartSubtitle}>Hourly visitor count</Text>
          {hourlyData.length > 0 ? (
            <View style={styles.hourlyChart}>
              {hourlyData.map((item, index) => {
                const maxCount = Math.max(...hourlyData.map(d => d.count), 1);
                const height = (item.count / maxCount) * 80;
                return (
                  <View key={index} style={styles.hourItem}>
                    <View style={styles.hourBarWrapper}>
                      <View style={[styles.hourBar, { height }]} />
                    </View>
                    <Text style={styles.hourValue}>{item.count}</Text>
                    <Text style={styles.hourLabel}>
                      {item.hour.toString().padStart(2, '0')}:00
                    </Text>
                  </View>
                );
              })}
            </View>
          ) : (
            <Text style={styles.emptyChartText}>No visitor data for today</Text>
          )}
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  header: {
    backgroundColor: '#FF7A5C',
    paddingHorizontal: 20,
    paddingTop: 50,
    paddingBottom: 20,
  },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerLeft: {
    width: 60,
  },
  headerCenter: {
    flex: 1,
    alignItems: 'center',
  },
  headerRight: {
    width: 60,
    alignItems: 'flex-end',
  },
  userSection: {
    alignItems: 'center',
    gap: 4,
  },
  logoutButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(239, 68, 68, 0.9)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  username: {
    fontSize: 10,
    fontFamily: 'Montserrat-Medium',
    color: '#FFFFFF',
    textAlign: 'center',
  },
  title: {
    fontSize: 18,
    fontFamily: 'Oswald-Bold',
    color: '#FFFFFF',
    letterSpacing: 3,
    textTransform: 'uppercase',
  },
  statsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    padding: 16,
    gap: 12,
  },
  statCard: {
    flex: 1,
    minWidth: 140,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 14,
    alignItems: 'center',
    shadowColor: '#171717',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 3,
    borderWidth: 1,
    borderColor: '#E5E5E5',
  },
  statIcon: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: '#FFF5F3',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  statValue: {
    fontSize: 28,
    fontFamily: 'Playfair-Bold',
    color: '#171717',
  },
  statLabel: {
    fontSize: 11,
    fontFamily: 'Montserrat-Medium',
    color: '#525252',
    marginTop: 4,
    letterSpacing: 0.3,
  },
  section: {
    padding: 16,
    paddingTop: 8,
  },
  sectionTitle: {
    fontSize: 18,
    fontFamily: 'Playfair-SemiBold',
    color: '#171717',
    marginBottom: 16,
    letterSpacing: 0.3,
  },
  actionsGrid: {
    flexDirection: 'row',
    gap: 16,
  },
  actionCard: {
    flex: 1,
    borderRadius: 16,
    padding: 24,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 130,
    shadowColor: '#171717',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 3,
  },
  actionText: {
    fontSize: 13,
    fontFamily: 'Montserrat-SemiBold',
    color: '#171717',
    marginTop: 12,
    textAlign: 'center',
    letterSpacing: 0.3,
  },
  chartCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    shadowColor: '#171717',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 4,
    borderWidth: 1,
    borderColor: '#E5E5E5',
  },
  chartTitle: {
    fontSize: 18,
    fontFamily: 'Playfair-SemiBold',
    color: '#171717',
    marginBottom: 4,
    letterSpacing: 0.3,
  },
  chartSubtitle: {
    fontSize: 12,
    fontFamily: 'Montserrat-Regular',
    color: '#9CA3AF',
    marginBottom: 20,
  },
  barChart: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-around',
    height: 150,
    gap: 8,
  },
  barContainer: {
    flex: 1,
    alignItems: 'center',
  },
  barWrapper: {
    flex: 1,
    width: '100%',
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  bar: {
    width: '80%',
    backgroundColor: '#FF9A6C',
    borderRadius: 4,
    minHeight: 4,
  },
  barValue: {
    fontSize: 11,
    fontFamily: 'Montserrat-SemiBold',
    color: '#171717',
    marginTop: 4,
  },
  barLabel: {
    fontSize: 10,
    fontFamily: 'Montserrat-Regular',
    color: '#525252',
    marginTop: 2,
  },
  listChart: {
    gap: 12,
  },
  listItem: {
    gap: 8,
  },
  listLabel: {
    fontSize: 14,
    fontFamily: 'Montserrat-Medium',
    color: '#171717',
  },
  listBarContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  listBar: {
    height: 24,
    backgroundColor: '#FF7A5C',
    borderRadius: 4,
    minWidth: 4,
  },
  listValue: {
    fontSize: 14,
    fontFamily: 'Montserrat-Bold',
    color: '#171717',
    minWidth: 30,
  },
  hourlyChart: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 12,
    height: 120,
    flexWrap: 'wrap',
  },
  hourItem: {
    alignItems: 'center',
    gap: 4,
  },
  hourBarWrapper: {
    height: 80,
    width: 40,
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  hourBar: {
    width: 30,
    backgroundColor: '#FF8A7A',
    borderRadius: 4,
    minHeight: 4,
  },
  hourValue: {
    fontSize: 11,
    fontFamily: 'Montserrat-SemiBold',
    color: '#171717',
  },
  hourLabel: {
    fontSize: 9,
    fontFamily: 'Montserrat-Regular',
    color: '#525252',
  },
  emptyChartText: {
    fontSize: 14,
    fontFamily: 'Montserrat-Regular',
    color: '#9CA3AF',
    textAlign: 'center',
    paddingVertical: 20,
  },
  dbStatus: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 18,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: 'rgba(232, 227, 219, 0.3)',
  },
  dbStatusText: {
    fontSize: 13,
    fontFamily: 'Montserrat-Regular',
    color: '#E5E5E5',
  },
  dbStatusTextSuccess: {
    fontSize: 13,
    fontFamily: 'Montserrat-SemiBold',
    color: '#D4F4DD',
  },
  dbStatusTextError: {
    fontSize: 13,
    fontFamily: 'Montserrat-SemiBold',
    color: '#FFD4D4',
  },
  dbStatsCard: {
    margin: 20,
    marginBottom: 0,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 24,
    shadowColor: '#171717',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 4,
    borderWidth: 1,
    borderColor: '#E5E5E5',
  },
  dbStatsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    marginBottom: 20,
    paddingBottom: 18,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E5E5',
  },
  dbStatsTitle: {
    fontSize: 18,
    fontFamily: 'Playfair-SemiBold',
    color: '#171717',
    letterSpacing: 0.3,
  },
  dbStatsGrid: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  dbStatItem: {
    alignItems: 'center',
  },
  dbStatValue: {
    fontSize: 32,
    fontFamily: 'Playfair-Bold',
    color: '#FF7A5C',
    marginBottom: 6,
  },
  dbStatLabel: {
    fontSize: 11,
    fontFamily: 'Montserrat-Medium',
    color: '#A3A3A3',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
});
