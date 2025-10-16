import { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  Platform,
  Alert,
} from 'react-native';
import { ScrollText, Search, Calendar, ListFilter as Filter, Download } from 'lucide-react-native';
import Logo from '@/components/Logo';
import { supabase } from '@/lib/supabase';
import * as XLSX from 'xlsx';

interface VisitorLog {
  id: string;
  check_in_time: string;
  check_out_time: string | null;
  status: string;
  visitors: {
    full_name: string;
    phone: string;
    from_company: string | null;
    email: string | null;
  } | null;
  tenants: {
    company_name: string;
  } | null;
}

export default function Logs() {
  const [loading, setLoading] = useState(false);
  const [logs, setLogs] = useState<VisitorLog[]>([]);
  const [filteredLogs, setFilteredLogs] = useState<VisitorLog[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'checked_in' | 'checked_out'>('all');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchLogs();
  }, []);

  useEffect(() => {
    filterLogs();
  }, [logs, searchQuery, statusFilter]);

  const fetchLogs = async () => {
    try {
      setLoading(true);
      const { data, error: fetchError } = await supabase
        .from('visitor_logs')
        .select('*, visitors(full_name, phone, from_company, email), tenants(company_name)')
        .order('check_in_time', { ascending: false })
        .limit(100);

      if (fetchError) throw fetchError;
      setLogs(data || []);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const filterLogs = () => {
    let filtered = logs;

    if (statusFilter !== 'all') {
      filtered = filtered.filter((log) => log.status === statusFilter);
    }

    if (searchQuery) {
      filtered = filtered.filter(
        (log) =>
          log.visitors &&
          (log.visitors.full_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
            log.visitors.phone.includes(searchQuery) ||
            log.visitors.email?.toLowerCase().includes(searchQuery.toLowerCase()))
      );
    }

    setFilteredLogs(filtered);
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString() + ' ' + date.toLocaleTimeString();
  };

  const formatDuration = (checkIn: string, checkOut: string | null) => {
    if (!checkOut) return 'Active';
    const diff = new Date(checkOut).getTime() - new Date(checkIn).getTime();
    const hours = Math.floor(diff / (1000 * 60 * 60));
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
    return `${hours}h ${minutes}m`;
  };

  const handleExportToExcel = () => {
    try {
      // Prepare data for Excel
      const excelData = filteredLogs.map((log) => ({
        'Visitor Name': log.visitors?.full_name || 'N/A',
        'Phone': log.visitors?.phone || 'N/A',
        'Company': log.visitors?.from_company || 'N/A',
        'Email': log.visitors?.email || 'N/A',
        'Visiting': log.tenants?.company_name || 'N/A',
        'Check-In Time': formatDate(log.check_in_time),
        'Check-Out Time': log.check_out_time ? formatDate(log.check_out_time) : 'Active',
        'Duration': formatDuration(log.check_in_time, log.check_out_time),
        'Status': log.status === 'checked_in' ? 'Active' : 'Checked Out',
      }));

      // Create workbook and worksheet
      const ws = XLSX.utils.json_to_sheet(excelData);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, 'Visitor Logs');

      // Set column widths
      ws['!cols'] = [
        { wch: 20 }, // Visitor Name
        { wch: 15 }, // Phone
        { wch: 20 }, // Company
        { wch: 25 }, // Email
        { wch: 20 }, // Visiting
        { wch: 20 }, // Check-In Time
        { wch: 20 }, // Check-Out Time
        { wch: 12 }, // Duration
        { wch: 12 }, // Status
      ];

      // Generate file
      const fileName = `Visitor_Logs_${new Date().toISOString().split('T')[0]}.xlsx`;

      if (Platform.OS === 'web') {
        // Web: Download file
        XLSX.writeFile(wb, fileName);
      } else {
        // Mobile: Would need additional setup for file system access
        Alert.alert('Info', 'Excel export is available on web version');
      }
    } catch (err: any) {
      setError('Failed to export to Excel: ' + err.message);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Logo size={40} />
        </View>
        <View style={styles.headerCenter}>
          <Text style={styles.title}>VISITOR LOGS</Text>
        </View>
        <View style={styles.headerRight}>
          <TouchableOpacity style={styles.downloadButton} onPress={handleExportToExcel}>
            <Download size={18} color="#FFFFFF" />
          </TouchableOpacity>
        </View>
      </View>

      {error && (
        <View style={styles.errorBanner}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      )}

      <View style={styles.filtersContainer}>
        <View style={styles.searchContainer}>
          <Search size={20} color="#FF7A5C" />
          <TextInput
            style={styles.searchInput}
            placeholder="Search by name, phone, or email..."
            placeholderTextColor="#9CA3AF"
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
        </View>

        <View style={styles.statusFilters}>
          <TouchableOpacity
            style={[styles.filterButton, statusFilter === 'all' && styles.filterButtonActive]}
            onPress={() => setStatusFilter('all')}>
            <Text
              style={[
                styles.filterButtonText,
                statusFilter === 'all' && styles.filterButtonTextActive,
              ]}>
              All
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[
              styles.filterButton,
              statusFilter === 'checked_in' && styles.filterButtonActive,
            ]}
            onPress={() => setStatusFilter('checked_in')}>
            <Text
              style={[
                styles.filterButtonText,
                statusFilter === 'checked_in' && styles.filterButtonTextActive,
              ]}>
              Active
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[
              styles.filterButton,
              statusFilter === 'checked_out' && styles.filterButtonActive,
            ]}
            onPress={() => setStatusFilter('checked_out')}>
            <Text
              style={[
                styles.filterButtonText,
                statusFilter === 'checked_out' && styles.filterButtonTextActive,
              ]}>
              Completed
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.statsBar}>
        <Text style={styles.statsText}>
          Showing {filteredLogs.length} of {logs.length} visits
        </Text>
      </View>

      <ScrollView style={styles.content}>
        {loading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#FF7A5C" />
          </View>
        ) : filteredLogs.length === 0 ? (
          <View style={styles.emptyState}>
            <ScrollText size={48} color="#FFC2B9" />
            <Text style={styles.emptyTitle}>No Visitor Logs</Text>
            <Text style={styles.emptyText}>
              {searchQuery || statusFilter !== 'all'
                ? 'No logs match your filters'
                : 'Visitor logs will appear here'}
            </Text>
          </View>
        ) : (
          filteredLogs.map((log) => (
            <View key={log.id} style={styles.card}>
              <View style={styles.cardHeader}>
                <Text style={styles.visitorName}>{log.visitors?.full_name}</Text>
                <View
                  style={[
                    styles.statusBadge,
                    log.status === 'checked_in' ? styles.statusActive : styles.statusCompleted,
                  ]}>
                  <Text
                    style={[
                      styles.statusText,
                      log.status === 'checked_in' ? styles.statusActiveText : styles.statusCompletedText,
                    ]}>
                    {log.status === 'checked_in' ? 'Active' : 'Completed'}
                  </Text>
                </View>
              </View>

              <Text style={styles.compactInfo}>
                {log.visitors?.phone} • {log.visitors?.from_company || 'No company'}
                {log.tenants && ` • Visited: ${log.tenants.company_name}`}
              </Text>

              <Text style={styles.compactInfo}>
                Check-in: {formatDate(log.check_in_time)}
                {log.check_out_time && ` • Check-out: ${formatDate(log.check_out_time)}`}
                {` • Duration: ${formatDuration(log.check_in_time, log.check_out_time)}`}
              </Text>
            </View>
          ))
        )}
      </ScrollView>
    </View>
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
    paddingTop: Platform.OS === 'ios' ? 60 : 40,
    paddingBottom: 20,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    shadowColor: '#171717',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 4,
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
  title: {
    fontSize: 18,
    fontFamily: 'Oswald-Bold',
    color: '#FFFFFF',
    letterSpacing: 3,
    textTransform: 'uppercase',
  },
  downloadButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#FF8A7A',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 2,
  },
  downloadText: {
    fontSize: 14,
    fontFamily: 'Poppins-SemiBold',
    color: '#FFFFFF',
  },
  filtersContainer: {
    padding: 16,
    paddingBottom: 8,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E5E5',
    gap: 12,
    marginBottom: 12,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    fontFamily: 'Montserrat-Regular',
    color: '#171717',
  },
  statusFilters: {
    flexDirection: 'row',
    gap: 8,
  },
  filterButton: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    padding: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E5E5E5',
  },
  filterButtonActive: {
    backgroundColor: '#FF9A6C',
    borderColor: '#FF9A6C',
  },
  filterButtonText: {
    fontSize: 14,
    fontFamily: 'Montserrat-Medium',
    color: '#FF7A5C',
  },
  filterButtonTextActive: {
    color: '#FFFFFF',
    fontFamily: 'Montserrat-Bold',
  },
  statsBar: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E5E5',
  },
  statsText: {
    fontSize: 14,
    fontFamily: 'Montserrat-Medium',
    color: '#FF7A5C',
  },
  errorBanner: {
    backgroundColor: '#FEE2E2',
    padding: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#FCA5A5',
  },
  errorText: {
    color: '#991B1B',
    fontFamily: 'Montserrat-Medium',
    fontSize: 14,
    textAlign: 'center',
  },
  content: {
    flex: 1,
    padding: 16,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingTop: 40,
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  emptyTitle: {
    fontSize: 20,
    fontFamily: 'Playfair-Bold',
    color: '#171717',
    marginTop: 16,
  },
  emptyText: {
    fontSize: 14,
    fontFamily: 'Montserrat-Regular',
    color: '#FF7A5C',
    marginTop: 8,
    textAlign: 'center',
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#171717',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
    borderWidth: 1,
    borderColor: '#E5E5E5',
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E5E5',
  },
  visitorName: {
    fontSize: 18,
    fontFamily: 'Playfair-Bold',
    color: '#171717',
    flex: 1,
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusActive: {
    backgroundColor: '#FFE8E3',
  },
  statusCompleted: {
    backgroundColor: '#E5E7EB',
  },
  statusText: {
    fontSize: 12,
    fontFamily: 'Montserrat-Bold',
  },
  statusActiveText: {
    color: '#065F46',
  },
  statusCompletedText: {
    color: '#4B5563',
  },
  cardRow: {
    flexDirection: 'row',
    marginBottom: 8,
  },
  label: {
    fontSize: 14,
    fontFamily: 'Montserrat-Medium',
    color: '#FF7A5C',
    width: 100,
  },
  value: {
    fontSize: 14,
    fontFamily: 'Montserrat-Regular',
    color: '#171717',
    flex: 1,
  },
  compactInfo: {
    fontSize: 13,
    fontFamily: 'Montserrat-Regular',
    color: '#FF7A5C',
    lineHeight: 20,
    marginBottom: 4,
  },
});
