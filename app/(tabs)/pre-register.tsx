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
  Platform,
} from 'react-native';
import { UserPlus, Plus, X, Calendar, Clock, ChevronDown } from 'lucide-react-native';
import Logo from '@/components/Logo';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/contexts/AuthContext';

interface Visitor {
  id: string;
  full_name: string;
  email: string | null;
  phone: string;
  from_company: string | null;
  visit_date: string;
  visit_time: string | null;
  host_employee_name: string;
  purpose: string | null;
  tenant_id: string | null;
  tenants?: { company_name: string };
}

interface Tenant {
  id: string;
  company_name: string;
}

export default function PreRegister() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [visitors, setVisitors] = useState<Visitor[]>([]);
  const [tenants, setTenants] = useState<Tenant[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const [form, setForm] = useState({
    full_name: '',
    email: '',
    phone: '',
    from_company: '',
    visit_date: new Date().toISOString().split('T')[0],
    visit_time: '',
    host_employee_name: '',
    host_contact_number: '',
    purpose: '',
    tenant_id: '',
  });
  const [showTenantPicker, setShowTenantPicker] = useState(false);
  const [showPurposePicker, setShowPurposePicker] = useState(false);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);

      const [visitorsRes, tenantsRes] = await Promise.all([
        supabase
          .from('visitors')
          .select('*, tenants(company_name)')
          .eq('is_pre_registered', true)
          .order('visit_date', { ascending: false }),
        supabase.from('tenants').select('id, company_name').eq('active', true),
      ]);

      if (visitorsRes.error) throw visitorsRes.error;
      if (tenantsRes.error) throw tenantsRes.error;

      const allVisitors = visitorsRes.data || [];

      const { data: checkedInLogs } = await supabase
        .from('visitor_logs')
        .select('visitor_id')
        .in('visitor_id', allVisitors.map(v => v.id));

      const checkedInIds = new Set((checkedInLogs || []).map(log => log.visitor_id));

      const uncheckedVisitors = allVisitors.filter(v => !checkedInIds.has(v.id));

      setVisitors(uncheckedVisitors);
      setTenants(tenantsRes.data || []);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async () => {
    if (!form.full_name || !form.phone || !form.visit_date || !form.host_employee_name) {
      setError('Please fill in all required fields');
      return;
    }

    try {
      setLoading(true);
      setError(null);

      const qrCode = `VIS-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

      const { error: insertError } = await supabase.from('visitors').insert({
        full_name: form.full_name,
        email: form.email || null,
        phone: `+91${form.phone}`,
        from_company: form.from_company || null,
        visit_date: form.visit_date,
        visit_time: form.visit_time || null,
        host_employee_name: form.host_employee_name,
        host_contact_number: form.host_contact_number ? `+91${form.host_contact_number}` : null,
        purpose: form.purpose || null,
        tenant_id: form.tenant_id || null,
        qr_code: qrCode,
        is_pre_registered: true,
        pre_registered_by: user?.id,
      });

      if (insertError) throw insertError;

      setSuccess('Visitor pre-registered successfully!');
      setModalVisible(false);
      setForm({
        full_name: '',
        email: '',
        phone: '',
        from_company: '',
        visit_date: new Date().toISOString().split('T')[0],
        visit_time: '',
        host_employee_name: '',
        host_contact_number: '',
        purpose: '',
        tenant_id: '',
      });
      fetchData();
      setTimeout(() => setSuccess(null), 3000);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.headerContent}>
          <View style={styles.headerLeft}>
            <Logo size={40} />
          </View>
          <View style={styles.headerCenter}>
            <Text style={styles.title}>PRE-REGISTER</Text>
          </View>
          <View style={styles.headerRight}>
            <TouchableOpacity style={styles.addButton} onPress={() => setModalVisible(true)}>
              <Plus size={24} color="#FFFFFF" />
            </TouchableOpacity>
          </View>
        </View>
      </View>

      {error && (
        <View style={styles.errorBanner}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      )}

      {success && (
        <View style={styles.successBanner}>
          <Text style={styles.successText}>{success}</Text>
        </View>
      )}

      <ScrollView style={styles.content}>
        {loading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#FF7A5C" />
          </View>
        ) : visitors.length === 0 ? (
          <View style={styles.emptyState}>
            <UserPlus size={48} color="#FFC2B9" />
            <Text style={styles.emptyTitle}>No Pre-Registered Visitors</Text>
            <Text style={styles.emptyText}>
              Tap the + button to pre-register your first visitor
            </Text>
          </View>
        ) : (
          visitors.map((visitor) => (
            <View key={visitor.id} style={styles.card}>
              <View style={styles.cardHeader}>
                <Text style={styles.visitorName}>{visitor.full_name}</Text>
                <Text style={styles.visitorDate}>{visitor.visit_date}</Text>
              </View>
              <View style={styles.visitorDetailsContainer}>
                <Text style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Mobile: </Text>
                  <Text style={styles.detailValue}>{visitor.phone}</Text>
                </Text>
                <Text style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Host: </Text>
                  <Text style={styles.detailValue}>{visitor.host_employee_name}</Text>
                </Text>
                {visitor.from_company && (
                  <Text style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Company: </Text>
                    <Text style={styles.detailValue}>{visitor.from_company}</Text>
                  </Text>
                )}
                {visitor.tenants && (
                  <Text style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Visiting: </Text>
                    <Text style={styles.detailValue}>{visitor.tenants.company_name}</Text>
                  </Text>
                )}
                {visitor.visit_time && (
                  <Text style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Visit Time: </Text>
                    <Text style={styles.detailValue}>{visitor.visit_time}</Text>
                  </Text>
                )}
              </View>
            </View>
          ))
        )}
      </ScrollView>

      <Modal
        visible={modalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setModalVisible(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Pre-Register Visitor</Text>
              <TouchableOpacity onPress={() => setModalVisible(false)}>
                <X size={24} color="#171717" />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalForm}>
              <Text style={styles.inputLabel}>Full Name *</Text>
              <TextInput
                style={styles.input}
                value={form.full_name}
                onChangeText={(text) => setForm({ ...form, full_name: text })}
                placeholder="Enter visitor's name"
                placeholderTextColor="#9CA3AF"
              />

              <Text style={styles.inputLabel}>Phone *</Text>
              <View style={styles.phoneInputContainer}>
                <Text style={styles.phonePrefix}>+91</Text>
                <TextInput
                  style={styles.phoneInput}
                  value={form.phone}
                  onChangeText={(text) => {
                    const cleaned = text.replace(/[^0-9]/g, '');
                    if (cleaned.length <= 10) {
                      setForm({ ...form, phone: cleaned });
                    }
                  }}
                  placeholder="Mobile number"
                  placeholderTextColor="#9CA3AF"
                  keyboardType="phone-pad"
                  maxLength={10}
                />
              </View>

              <Text style={styles.inputLabel}>Email</Text>
              <TextInput
                style={styles.input}
                value={form.email}
                onChangeText={(text) => setForm({ ...form, email: text })}
                placeholder="Enter email"
                placeholderTextColor="#9CA3AF"
                keyboardType="email-address"
                autoCapitalize="none"
              />

              <Text style={styles.inputLabel}>Company</Text>
              <TextInput
                style={styles.input}
                value={form.from_company}
                onChangeText={(text) => setForm({ ...form, from_company: text })}
                placeholder="Visitor's company"
                placeholderTextColor="#9CA3AF"
              />

              <Text style={styles.inputLabel}>Visit Date *</Text>
              <TextInput
                style={styles.input}
                value={form.visit_date}
                onChangeText={(text) => setForm({ ...form, visit_date: text })}
                placeholder="YYYY-MM-DD"
                placeholderTextColor="#9CA3AF"
              />

              <Text style={styles.inputLabel}>Visit Time</Text>
              <TextInput
                style={styles.input}
                value={form.visit_time}
                onChangeText={(text) => setForm({ ...form, visit_time: text })}
                placeholder="HH:MM"
                placeholderTextColor="#9CA3AF"
              />

              <Text style={styles.inputLabel}>Host Employee Name *</Text>
              <TextInput
                style={styles.input}
                value={form.host_employee_name}
                onChangeText={(text) => setForm({ ...form, host_employee_name: text })}
                placeholder="Who they're visiting"
                placeholderTextColor="#9CA3AF"
              />

              <Text style={styles.inputLabel}>Host Contact Number</Text>
              <View style={styles.phoneInputContainer}>
                <Text style={styles.phonePrefix}>+91</Text>
                <TextInput
                  style={styles.phoneInput}
                  value={form.host_contact_number}
                  onChangeText={(text) => {
                    const cleaned = text.replace(/[^0-9]/g, '');
                    if (cleaned.length <= 10) {
                      setForm({ ...form, host_contact_number: cleaned });
                    }
                  }}
                  placeholder="Host mobile number"
                  placeholderTextColor="#9CA3AF"
                  keyboardType="phone-pad"
                  maxLength={10}
                />
              </View>

              <Text style={styles.inputLabel}>Visiting Tenant</Text>
              <TouchableOpacity
                style={styles.dropdownInput}
                onPress={() => setShowTenantPicker(true)}>
                <Text style={form.tenant_id ? styles.dropdownText : styles.dropdownPlaceholder}>
                  {form.tenant_id
                    ? tenants.find((t) => t.id === form.tenant_id)?.company_name
                    : 'Select tenant'}
                </Text>
                <ChevronDown size={20} color="#FF7A5C" />
              </TouchableOpacity>

              <Text style={styles.inputLabel}>Purpose</Text>
              <TouchableOpacity
                style={styles.dropdownInput}
                onPress={() => setShowPurposePicker(true)}>
                <Text style={form.purpose ? styles.dropdownText : styles.dropdownPlaceholder}>
                  {form.purpose || 'Select purpose'}
                </Text>
                <ChevronDown size={20} color="#FF7A5C" />
              </TouchableOpacity>
            </ScrollView>

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.cancelButton}
                onPress={() => setModalVisible(false)}>
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.submitButton, loading && styles.submitButtonDisabled]}
                onPress={handleSubmit}
                disabled={loading}>
                {loading ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <Text style={styles.submitButtonText}>Register</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      <Modal
        visible={showTenantPicker}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowTenantPicker(false)}>
        <View style={styles.pickerModalOverlay}>
          <View style={styles.pickerModalContent}>
            <View style={styles.pickerModalHeader}>
              <Text style={styles.pickerModalTitle}>Select Tenant</Text>
              <TouchableOpacity onPress={() => setShowTenantPicker(false)}>
                <X size={24} color="#171717" />
              </TouchableOpacity>
            </View>
            <ScrollView style={styles.pickerModalList}>
              {tenants.map((tenant) => (
                <TouchableOpacity
                  key={tenant.id}
                  style={[
                    styles.pickerModalOption,
                    form.tenant_id === tenant.id && styles.pickerModalOptionSelected,
                  ]}
                  onPress={() => {
                    setForm({ ...form, tenant_id: tenant.id });
                    setShowTenantPicker(false);
                  }}>
                  <Text
                    style={[
                      styles.pickerModalOptionText,
                      form.tenant_id === tenant.id && styles.pickerModalOptionTextSelected,
                    ]}>
                    {tenant.company_name}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>

      <Modal
        visible={showPurposePicker}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowPurposePicker(false)}>
        <View style={styles.pickerModalOverlay}>
          <View style={styles.pickerModalContent}>
            <View style={styles.pickerModalHeader}>
              <Text style={styles.pickerModalTitle}>Select Purpose</Text>
              <TouchableOpacity onPress={() => setShowPurposePicker(false)}>
                <X size={24} color="#171717" />
              </TouchableOpacity>
            </View>
            <ScrollView style={styles.pickerModalList}>
              {['Official', 'Personal', 'Vendor', 'Employee', 'Others'].map((purposeOption) => (
                <TouchableOpacity
                  key={purposeOption}
                  style={[
                    styles.pickerModalOption,
                    form.purpose === purposeOption && styles.pickerModalOptionSelected,
                  ]}
                  onPress={() => {
                    setForm({ ...form, purpose: purposeOption });
                    setShowPurposePicker(false);
                  }}>
                  <Text
                    style={[
                      styles.pickerModalOptionText,
                      form.purpose === purposeOption && styles.pickerModalOptionTextSelected,
                    ]}>
                    {purposeOption}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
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
    backgroundColor: '#FF7A5C',
    paddingHorizontal: 20,
    paddingTop: Platform.OS === 'ios' ? 60 : 40,
    paddingBottom: 20,
    shadowColor: '#171717',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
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
  title: {
    fontSize: 18,
    fontFamily: 'Oswald-Bold',
    color: '#FFFFFF',
    letterSpacing: 3,
    textTransform: 'uppercase',
  },
  addButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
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
  successBanner: {
    backgroundColor: '#FFE8E3',
    padding: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#6EE7B7',
  },
  successText: {
    color: '#065F46',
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
    color: '#525252',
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
  visitorDate: {
    fontSize: 14,
    fontFamily: 'Montserrat-Medium',
    color: '#525252',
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
  },
  visitorDetailsContainer: {
    gap: 6,
    marginBottom: 12,
  },
  detailRow: {
    fontSize: 13,
    lineHeight: 18,
  },
  detailLabel: {
    fontFamily: 'Montserrat-SemiBold',
    color: '#525252',
  },
  detailValue: {
    fontFamily: 'Montserrat-Regular',
    color: '#171717',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '90%',
    paddingBottom: Platform.OS === 'ios' ? 34 : 16,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E5E5',
  },
  modalTitle: {
    fontSize: 20,
    fontFamily: 'Playfair-Bold',
    color: '#171717',
  },
  modalForm: {
    padding: 20,
  },
  inputLabel: {
    fontSize: 14,
    fontFamily: 'Montserrat-Medium',
    color: '#171717',
    marginBottom: 8,
    marginTop: 12,
  },
  input: {
    backgroundColor: '#FAFAFA',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    fontFamily: 'Montserrat-Regular',
    color: '#171717',
    borderWidth: 1,
    borderColor: '#E5E5E5',
  },
  phoneInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FAFAFA',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E5E5E5',
    paddingLeft: 12,
  },
  phonePrefix: {
    fontSize: 16,
    fontFamily: 'Montserrat-SemiBold',
    color: '#171717',
    marginRight: 8,
  },
  phoneInput: {
    flex: 1,
    padding: 12,
    fontSize: 16,
    fontFamily: 'Montserrat-Regular',
    color: '#171717',
  },
  textArea: {
    height: 80,
    textAlignVertical: 'top',
  },
  pickerContainer: {
    gap: 8,
  },
  pickerOption: {
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    padding: 12,
    borderWidth: 1,
    borderColor: '#E5E5E5',
  },
  pickerOptionSelected: {
    backgroundColor: '#FF7A5C',
    borderColor: '#FF7A5C',
  },
  pickerOptionText: {
    fontSize: 14,
    fontFamily: 'Montserrat-Regular',
    color: '#171717',
  },
  pickerOptionTextSelected: {
    color: '#FFFFFF',
    fontFamily: 'Montserrat-Medium',
  },
  dropdownInput: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FAFAFA',
    borderRadius: 8,
    padding: 12,
    borderWidth: 1,
    borderColor: '#E5E5E5',
    marginBottom: 16,
  },
  dropdownText: {
    fontSize: 14,
    fontFamily: 'Montserrat-Medium',
    color: '#171717',
    flex: 1,
  },
  dropdownPlaceholder: {
    fontSize: 14,
    fontFamily: 'Montserrat-Regular',
    color: '#9CA3AF',
    flex: 1,
  },
  pickerModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  pickerModalContent: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '70%',
    shadowColor: '#171717',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 5,
  },
  pickerModalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E5E5',
  },
  pickerModalTitle: {
    fontSize: 18,
    fontFamily: 'Montserrat-SemiBold',
    color: '#171717',
  },
  pickerModalList: {
    padding: 16,
  },
  pickerModalOption: {
    backgroundColor: '#FAFAFA',
    borderRadius: 8,
    padding: 16,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#E5E5E5',
  },
  pickerModalOptionSelected: {
    backgroundColor: '#FF7A5C',
    borderColor: '#FF7A5C',
  },
  pickerModalOptionText: {
    fontSize: 16,
    fontFamily: 'Montserrat-Regular',
    color: '#171717',
  },
  pickerModalOptionTextSelected: {
    color: '#FFFFFF',
    fontFamily: 'Montserrat-SemiBold',
  },
  modalActions: {
    flexDirection: 'row',
    padding: 20,
    gap: 12,
    borderTopWidth: 1,
    borderTopColor: '#E5E5E5',
  },
  cancelButton: {
    flex: 1,
    backgroundColor: '#FAFAFA',
    borderRadius: 8,
    padding: 16,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E5E5E5',
  },
  cancelButtonText: {
    fontSize: 16,
    fontFamily: 'Montserrat-Medium',
    color: '#525252',
  },
  submitButton: {
    flex: 1,
    backgroundColor: '#FF7A5C',
    borderRadius: 8,
    padding: 16,
    alignItems: 'center',
  },
  submitButtonDisabled: {
    opacity: 0.6,
  },
  submitButtonText: {
    fontSize: 16,
    fontFamily: 'Montserrat-Bold',
    color: '#FFFFFF',
  },
});
