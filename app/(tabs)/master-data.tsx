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
} from 'react-native';
import { supabase } from '@/lib/supabase';
import { Campus, Building, Tenant } from '@/types/database';
import { Building2, MapPin, Users, Plus, Edit, X } from 'lucide-react-native';
import Logo from '@/components/Logo';

type TabType = 'campuses' | 'buildings' | 'tenants';
type ModalMode = 'add' | 'edit' | null;

export default function MasterDataScreen() {
  const [activeTab, setActiveTab] = useState<TabType>('campuses');
  const [loading, setLoading] = useState(true);
  const [modalVisible, setModalVisible] = useState(false);
  const [modalMode, setModalMode] = useState<ModalMode>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const [campuses, setCampuses] = useState<Campus[]>([]);
  const [buildings, setBuildings] = useState<Building[]>([]);
  const [tenants, setTenants] = useState<Tenant[]>([]);

  const [campusForm, setCampusForm] = useState({
    id: '',
    name: '',
    address: '',
    active: true,
  });

  const [buildingForm, setBuildingForm] = useState({
    id: '',
    name: '',
    campus_id: '',
    floors: 0,
    main_contact: '',
    active: true,
  });

  const [tenantForm, setTenantForm] = useState({
    id: '',
    company_name: '',
    building_id: '',
    floor_number: '',
    office_number: '',
    contact_person: '',
    contact_email: '',
    contact_phone: '',
    active: true,
  });

  useEffect(() => {
    fetchData();
  }, [activeTab]);

  const fetchData = async () => {
    setLoading(true);
    try {
      if (activeTab === 'campuses') {
        const { data } = await supabase
          .from('campuses')
          .select('*')
          .order('name');
        if (data) setCampuses(data);
      } else if (activeTab === 'buildings') {
        const { data } = await supabase
          .from('buildings')
          .select('*, campuses(name)')
          .order('name');
        if (data) setBuildings(data);
      } else if (activeTab === 'tenants') {
        const { data } = await supabase
          .from('tenants')
          .select('*, buildings(name, campuses(name))')
          .order('company_name');
        if (data) setTenants(data);
      }
    } catch (err) {
      console.error('Error fetching data:', err);
    } finally {
      setLoading(false);
    }
  };

  const openAddModal = () => {
    resetForms();
    setModalMode('add');
    setModalVisible(true);
  };

  const openEditModal = (item: any) => {
    if (activeTab === 'campuses') {
      setCampusForm(item);
    } else if (activeTab === 'buildings') {
      setBuildingForm(item);
    } else if (activeTab === 'tenants') {
      setTenantForm(item);
    }
    setModalMode('edit');
    setModalVisible(true);
  };

  const resetForms = () => {
    setCampusForm({ id: '', name: '', address: '', active: true });
    setBuildingForm({ id: '', name: '', campus_id: '', floors: 0, main_contact: '', active: true });
    setTenantForm({
      id: '',
      company_name: '',
      building_id: '',
      floor_number: '',
      office_number: '',
      contact_person: '',
      contact_email: '',
      contact_phone: '',
      active: true,
    });
  };

  const handleSave = async () => {
    setError(null);
    try {
      if (activeTab === 'campuses') {
        if (!campusForm.name) {
          setError('Campus name is required');
          return;
        }
        if (modalMode === 'add') {
          await supabase.from('campuses').insert({
            name: campusForm.name,
            address: campusForm.address,
            active: campusForm.active,
          });
        } else {
          await supabase
            .from('campuses')
            .update({
              name: campusForm.name,
              address: campusForm.address,
              active: campusForm.active,
            })
            .eq('id', campusForm.id);
        }
      } else if (activeTab === 'buildings') {
        if (!buildingForm.name || !buildingForm.campus_id) {
          setError('Building name and campus are required');
          return;
        }
        if (modalMode === 'add') {
          await supabase.from('buildings').insert({
            name: buildingForm.name,
            campus_id: buildingForm.campus_id,
            floors: buildingForm.floors,
            main_contact: buildingForm.main_contact,
            active: buildingForm.active,
          });
        } else {
          await supabase
            .from('buildings')
            .update({
              name: buildingForm.name,
              campus_id: buildingForm.campus_id,
              floors: buildingForm.floors,
              main_contact: buildingForm.main_contact,
              active: buildingForm.active,
            })
            .eq('id', buildingForm.id);
        }
      } else if (activeTab === 'tenants') {
        if (!tenantForm.company_name || !tenantForm.building_id) {
          setError('Company name and building are required');
          return;
        }
        if (modalMode === 'add') {
          await supabase.from('tenants').insert({
            company_name: tenantForm.company_name,
            building_id: tenantForm.building_id,
            floor_number: tenantForm.floor_number,
            office_number: tenantForm.office_number,
            contact_person: tenantForm.contact_person,
            contact_email: tenantForm.contact_email,
            contact_phone: tenantForm.contact_phone,
            active: tenantForm.active,
          });
        } else {
          await supabase
            .from('tenants')
            .update({
              company_name: tenantForm.company_name,
              building_id: tenantForm.building_id,
              floor_number: tenantForm.floor_number,
              office_number: tenantForm.office_number,
              contact_person: tenantForm.contact_person,
              contact_email: tenantForm.contact_email,
              contact_phone: tenantForm.contact_phone,
              active: tenantForm.active,
            })
            .eq('id', tenantForm.id);
        }
      }

      setSuccess('Saved successfully!');
      setModalVisible(false);
      fetchData();
      setTimeout(() => setSuccess(null), 3000);
    } catch (err: any) {
      setError(err.message || 'Failed to save');
    }
  };

  const renderCampuses = () => (
    <View style={styles.listContainer}>
      {campuses.map((campus) => (
        <TouchableOpacity
          key={campus.id}
          style={styles.card}
          onPress={() => openEditModal(campus)}
        >
          <View style={styles.cardHeader}>
            <MapPin size={24} color="#FF7A5C" />
            <View style={styles.cardContent}>
              <Text style={styles.cardTitle}>{campus.name}</Text>
              <Text style={styles.cardSubtitle}>{campus.address || 'No address'}</Text>
            </View>
            <View style={[styles.badge, campus.active ? styles.badgeActive : styles.badgeInactive]}>
              <Text style={styles.badgeText}>{campus.active ? 'Active' : 'Inactive'}</Text>
            </View>
          </View>
        </TouchableOpacity>
      ))}
    </View>
  );

  const renderBuildings = () => (
    <View style={styles.listContainer}>
      {buildings.map((building: any) => (
        <TouchableOpacity
          key={building.id}
          style={styles.card}
          onPress={() => openEditModal(building)}
        >
          <View style={styles.cardHeader}>
            <Building2 size={24} color="#FF7A5C" />
            <View style={styles.cardContent}>
              <Text style={styles.cardTitle}>{building.name}</Text>
              <Text style={styles.cardSubtitle}>
                {building.campuses?.name || 'Unknown Campus'} • {building.floors} floors
              </Text>
            </View>
            <View style={[styles.badge, building.active ? styles.badgeActive : styles.badgeInactive]}>
              <Text style={styles.badgeText}>{building.active ? 'Active' : 'Inactive'}</Text>
            </View>
          </View>
        </TouchableOpacity>
      ))}
    </View>
  );

  const renderTenants = () => (
    <View style={styles.listContainer}>
      {tenants.map((tenant: any) => (
        <TouchableOpacity
          key={tenant.id}
          style={styles.card}
          onPress={() => openEditModal(tenant)}
        >
          <View style={styles.cardHeader}>
            <Users size={24} color="#FF7A5C" />
            <View style={styles.cardContent}>
              <Text style={styles.cardTitle}>{tenant.company_name}</Text>
              <Text style={styles.cardSubtitle}>
                {tenant.buildings?.name || 'Unknown Building'} • Floor {tenant.floor_number || 'N/A'}
              </Text>
            </View>
            <View style={[styles.badge, tenant.active ? styles.badgeActive : styles.badgeInactive]}>
              <Text style={styles.badgeText}>{tenant.active ? 'Active' : 'Inactive'}</Text>
            </View>
          </View>
        </TouchableOpacity>
      ))}
    </View>
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.headerContent}>
          <View style={styles.headerLeft}>
            <Logo size={40} />
          </View>
          <View style={styles.headerCenter}>
            <Text style={styles.title}>MASTER DATA</Text>
          </View>
          <View style={styles.headerRight}>
            <TouchableOpacity style={styles.addButton} onPress={openAddModal}>
              <Plus size={20} color="#fff" />
            </TouchableOpacity>
          </View>
        </View>
      </View>

      {success && (
        <View style={styles.successContainer}>
          <Text style={styles.successText}>{success}</Text>
        </View>
      )}

      <View style={styles.tabs}>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'campuses' && styles.tabActive]}
          onPress={() => setActiveTab('campuses')}
        >
          <Text style={[styles.tabText, activeTab === 'campuses' && styles.tabTextActive]}>
            Campuses
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'buildings' && styles.tabActive]}
          onPress={() => setActiveTab('buildings')}
        >
          <Text style={[styles.tabText, activeTab === 'buildings' && styles.tabTextActive]}>
            Buildings
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'tenants' && styles.tabActive]}
          onPress={() => setActiveTab('tenants')}
        >
          <Text style={[styles.tabText, activeTab === 'tenants' && styles.tabTextActive]}>
            Tenants
          </Text>
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.content}>
        {loading ? (
          <ActivityIndicator size="large" color="#FF7A5C" style={{ marginTop: 40 }} />
        ) : (
          <>
            {activeTab === 'campuses' && renderCampuses()}
            {activeTab === 'buildings' && renderBuildings()}
            {activeTab === 'tenants' && renderTenants()}
          </>
        )}
      </ScrollView>

      <Modal visible={modalVisible} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                {modalMode === 'add' ? 'Add' : 'Edit'} {activeTab === 'campuses' ? 'Campus' : activeTab === 'buildings' ? 'Building' : 'Tenant'}
              </Text>
              <TouchableOpacity onPress={() => setModalVisible(false)}>
                <X size={24} color="#64748b" />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalForm}>
              {error && (
                <View style={styles.errorContainer}>
                  <Text style={styles.errorText}>{error}</Text>
                </View>
              )}

              {activeTab === 'campuses' && (
                <>
                  <View style={styles.inputContainer}>
                    <Text style={styles.label}>Campus Name *</Text>
                    <TextInput
                      style={styles.input}
                      value={campusForm.name}
                      onChangeText={(text) => setCampusForm({ ...campusForm, name: text })}
                      placeholder="Enter campus name"
                    />
                  </View>
                  <View style={styles.inputContainer}>
                    <Text style={styles.label}>Address</Text>
                    <TextInput
                      style={styles.input}
                      value={campusForm.address}
                      onChangeText={(text) => setCampusForm({ ...campusForm, address: text })}
                      placeholder="Enter address"
                    />
                  </View>
                  <TouchableOpacity
                    style={styles.toggleButton}
                    onPress={() => setCampusForm({ ...campusForm, active: !campusForm.active })}
                  >
                    <Text style={styles.toggleLabel}>Active Status</Text>
                    <View style={[styles.toggle, campusForm.active && styles.toggleActive]}>
                      <View style={[styles.toggleThumb, campusForm.active && styles.toggleThumbActive]} />
                    </View>
                  </TouchableOpacity>
                </>
              )}

              {activeTab === 'buildings' && (
                <>
                  <View style={styles.inputContainer}>
                    <Text style={styles.label}>Building Name *</Text>
                    <TextInput
                      style={styles.input}
                      value={buildingForm.name}
                      onChangeText={(text) => setBuildingForm({ ...buildingForm, name: text })}
                      placeholder="Enter building name"
                    />
                  </View>
                  <View style={styles.inputContainer}>
                    <Text style={styles.label}>Campus *</Text>
                    <View style={styles.pickerContainer}>
                      {campuses.map((campus) => (
                        <TouchableOpacity
                          key={campus.id}
                          style={[
                            styles.pickerOption,
                            buildingForm.campus_id === campus.id && styles.pickerOptionSelected,
                          ]}
                          onPress={() => setBuildingForm({ ...buildingForm, campus_id: campus.id })}
                        >
                          <Text
                            style={[
                              styles.pickerOptionText,
                              buildingForm.campus_id === campus.id && styles.pickerOptionTextSelected,
                            ]}
                          >
                            {campus.name}
                          </Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                  </View>
                  <View style={styles.inputContainer}>
                    <Text style={styles.label}>Number of Floors</Text>
                    <TextInput
                      style={styles.input}
                      value={String(buildingForm.floors)}
                      onChangeText={(text) => setBuildingForm({ ...buildingForm, floors: parseInt(text) || 0 })}
                      placeholder="Enter number of floors"
                      keyboardType="numeric"
                    />
                  </View>
                  <View style={styles.inputContainer}>
                    <Text style={styles.label}>Main Contact</Text>
                    <TextInput
                      style={styles.input}
                      value={buildingForm.main_contact}
                      onChangeText={(text) => setBuildingForm({ ...buildingForm, main_contact: text })}
                      placeholder="Enter main contact"
                    />
                  </View>
                </>
              )}

              {activeTab === 'tenants' && (
                <>
                  <View style={styles.inputContainer}>
                    <Text style={styles.label}>Company Name *</Text>
                    <TextInput
                      style={styles.input}
                      value={tenantForm.company_name}
                      onChangeText={(text) => setTenantForm({ ...tenantForm, company_name: text })}
                      placeholder="Enter company name"
                    />
                  </View>
                  <View style={styles.inputContainer}>
                    <Text style={styles.label}>Building *</Text>
                    <View style={styles.pickerContainer}>
                      {buildings.map((building) => (
                        <TouchableOpacity
                          key={building.id}
                          style={[
                            styles.pickerOption,
                            tenantForm.building_id === building.id && styles.pickerOptionSelected,
                          ]}
                          onPress={() => setTenantForm({ ...tenantForm, building_id: building.id })}
                        >
                          <Text
                            style={[
                              styles.pickerOptionText,
                              tenantForm.building_id === building.id && styles.pickerOptionTextSelected,
                            ]}
                          >
                            {building.name}
                          </Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                  </View>
                  <View style={styles.inputContainer}>
                    <Text style={styles.label}>Floor Number</Text>
                    <TextInput
                      style={styles.input}
                      value={tenantForm.floor_number}
                      onChangeText={(text) => setTenantForm({ ...tenantForm, floor_number: text })}
                      placeholder="e.g., 3rd Floor"
                    />
                  </View>
                  <View style={styles.inputContainer}>
                    <Text style={styles.label}>Office Number</Text>
                    <TextInput
                      style={styles.input}
                      value={tenantForm.office_number}
                      onChangeText={(text) => setTenantForm({ ...tenantForm, office_number: text })}
                      placeholder="e.g., Suite 301"
                    />
                  </View>
                  <View style={styles.inputContainer}>
                    <Text style={styles.label}>Contact Person</Text>
                    <TextInput
                      style={styles.input}
                      value={tenantForm.contact_person}
                      onChangeText={(text) => setTenantForm({ ...tenantForm, contact_person: text })}
                      placeholder="Enter contact person name"
                    />
                  </View>
                  <View style={styles.inputContainer}>
                    <Text style={styles.label}>Contact Email</Text>
                    <TextInput
                      style={styles.input}
                      value={tenantForm.contact_email}
                      onChangeText={(text) => setTenantForm({ ...tenantForm, contact_email: text })}
                      placeholder="Enter email"
                      keyboardType="email-address"
                    />
                  </View>
                  <View style={styles.inputContainer}>
                    <Text style={styles.label}>Contact Phone</Text>
                    <TextInput
                      style={styles.input}
                      value={tenantForm.contact_phone}
                      onChangeText={(text) => setTenantForm({ ...tenantForm, contact_phone: text })}
                      placeholder="Enter phone"
                      keyboardType="phone-pad"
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
              <TouchableOpacity style={styles.saveButton} onPress={handleSave}>
                <Text style={styles.saveButtonText}>Save</Text>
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
    backgroundColor: '#f8fafc',
  },
  header: {
    backgroundColor: '#FF7A5C',
    paddingHorizontal: 20,
    paddingTop: 50,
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
    justifyContent: 'center',
    alignItems: 'center',
  },
  tabs: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
  },
  tab: {
    flex: 1,
    paddingVertical: 16,
    alignItems: 'center',
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  tabActive: {
    borderBottomColor: '#FF7A5C',
  },
  tabText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#64748b',
  },
  tabTextActive: {
    color: '#FF7A5C',
  },
  content: {
    flex: 1,
  },
  listContainer: {
    padding: 16,
    gap: 12,
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  cardContent: {
    flex: 1,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1e293b',
  },
  cardSubtitle: {
    fontSize: 14,
    color: '#64748b',
    marginTop: 4,
  },
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  badgeActive: {
    backgroundColor: '#FFE8E3',
  },
  badgeInactive: {
    backgroundColor: '#fee2e2',
  },
  badgeText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#FF7A5C',
  },
  successContainer: {
    backgroundColor: '#FFE8E3',
    padding: 12,
    marginHorizontal: 16,
    marginTop: 16,
    borderRadius: 8,
  },
  successText: {
    color: '#FF7A5C',
    fontSize: 14,
    textAlign: 'center',
  },
  errorContainer: {
    backgroundColor: '#fee2e2',
    borderRadius: 8,
    padding: 12,
    marginBottom: 16,
  },
  errorText: {
    color: '#dc2626',
    fontSize: 14,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '90%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1e293b',
  },
  modalForm: {
    padding: 20,
  },
  inputContainer: {
    marginBottom: 16,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#334155',
    marginBottom: 8,
  },
  input: {
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 8,
    padding: 12,
    fontSize: 15,
    color: '#1e293b',
  },
  pickerContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  pickerOption: {
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  pickerOptionSelected: {
    backgroundColor: '#FF7A5C',
    borderColor: '#FF7A5C',
  },
  pickerOptionText: {
    fontSize: 14,
    color: '#1e293b',
    fontWeight: '500',
  },
  pickerOptionTextSelected: {
    color: '#fff',
  },
  toggleButton: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
  },
  toggleLabel: {
    fontSize: 15,
    fontWeight: '600',
    color: '#334155',
  },
  toggle: {
    width: 50,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#cbd5e1',
    justifyContent: 'center',
    padding: 2,
  },
  toggleActive: {
    backgroundColor: '#FF7A5C',
  },
  toggleThumb: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#fff',
  },
  toggleThumbActive: {
    alignSelf: 'flex-end',
  },
  modalFooter: {
    flexDirection: 'row',
    padding: 20,
    gap: 12,
    borderTopWidth: 1,
    borderTopColor: '#e2e8f0',
  },
  cancelButton: {
    flex: 1,
    padding: 16,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    alignItems: 'center',
  },
  cancelButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#64748b',
  },
  saveButton: {
    flex: 1,
    padding: 16,
    borderRadius: 8,
    backgroundColor: '#FF7A5C',
    alignItems: 'center',
  },
  saveButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
  },
});
