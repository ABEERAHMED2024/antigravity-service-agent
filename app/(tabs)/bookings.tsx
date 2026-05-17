import React, { useEffect, useState } from 'react';
import {
  View, Text, ScrollView, StyleSheet, TouchableOpacity,
  ActivityIndicator, RefreshControl, Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

const BACKEND_URL = 'https://antigravity-orchestrator-PLACEHOLDER.run.app';

const C = {
  bg:      '#0D1B2A',
  surface: '#122236',
  card:    '#162B42',
  border:  '#1E3A5F',
  accent:  '#4FC3F7',
  accentDim: '#1A4A6E',
  amber:   '#FFB74D',
  green:   '#66BB6A',
  red:     '#EF5350',
  text:    '#E8F4FD',
  textDim: '#7BA7C7',
  textFaint: '#3A6080',
};

type BookingStatus = 'confirmed' | 'cancelled' | 'completed';

const STATUS_CONFIG: Record<BookingStatus, { icon: string; color: string; bg: string; label: string }> = {
  confirmed: { icon: 'checkmark-circle', color: C.green,  bg: '#1B3B1C', label: 'CONFIRMED' },
  cancelled:  { icon: 'close-circle',    color: C.red,    bg: '#3B1B1B', label: 'CANCELLED' },
  completed:  { icon: 'star-circle',     color: C.amber,  bg: '#3B2A0A', label: 'COMPLETED' },
};

function BookingCard({ booking, onCancel }: { booking: any; onCancel: (id: string) => void }) {
  const status = STATUS_CONFIG[booking.status as BookingStatus] || STATUS_CONFIG.confirmed;
  const createdDate = new Date(booking.createdAt).toLocaleString('en-PK', { timeZone: 'Asia/Karachi', hour12: true, month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });

  return (
    <View style={styles.bookingCard}>
      {/* Status Header */}
      <View style={styles.cardHeader}>
        <View style={[styles.statusChip, { backgroundColor: status.bg }]}>
          <Ionicons name={status.icon as any} size={14} color={status.color} />
          <Text style={[styles.statusText, { color: status.color }]}>{status.label}</Text>
        </View>
        <Text style={styles.bookingId}>{booking.bookingId}</Text>
      </View>

      {/* Provider Info */}
      <View style={styles.providerRow}>
        <View style={styles.avatarSmall}>
          <Text style={styles.avatarSmallText}>
            {booking.providerName?.split(' ').slice(0,2).map((w: string) => w[0]).join('') || '??'}
          </Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.providerNameText}>{booking.providerName}</Text>
          <Text style={styles.serviceTypeText}>{booking.serviceType}</Text>
        </View>
        <Text style={styles.priceText}>PKR {booking.quote?.totalPrice || '—'}</Text>
      </View>

      {/* Details Grid */}
      <View style={styles.detailsGrid}>
        <View style={styles.detailItem}>
          <Ionicons name="location" size={13} color={C.accent} />
          <Text style={styles.detailText}>{booking.location}</Text>
        </View>
        <View style={styles.detailItem}>
          <Ionicons name="time" size={13} color={C.accent} />
          <Text style={styles.detailText}>{booking.slot}</Text>
        </View>
        <View style={styles.detailItem}>
          <Ionicons name="alarm" size={13} color={C.amber} />
          <Text style={styles.detailText} numberOfLines={1}>{booking.reminderScheduled}</Text>
        </View>
        <View style={styles.detailItem}>
          <Ionicons name="create" size={13} color={C.textFaint} />
          <Text style={styles.detailText}>{createdDate}</Text>
        </View>
      </View>

      {/* Before/After State */}
      <View style={styles.timelineRow}>
        <View style={styles.timelineStep}>
          <View style={[styles.timelineDot, { backgroundColor: C.green }]} />
          <Text style={styles.timelineLabel}>Request</Text>
        </View>
        <View style={[styles.timelineConnector, { backgroundColor: C.green }]} />
        <View style={styles.timelineStep}>
          <View style={[styles.timelineDot, { backgroundColor: C.green }]} />
          <Text style={styles.timelineLabel}>Matched</Text>
        </View>
        <View style={[styles.timelineConnector, { backgroundColor: booking.status === 'confirmed' || booking.status === 'completed' ? C.green : C.red }]} />
        <View style={styles.timelineStep}>
          <View style={[styles.timelineDot, { backgroundColor: status.color }]} />
          <Text style={[styles.timelineLabel, { color: status.color }]}>{status.label}</Text>
        </View>
        {booking.status === 'confirmed' && (
          <>
            <View style={[styles.timelineConnector, { backgroundColor: C.textFaint }]} />
            <View style={styles.timelineStep}>
              <View style={[styles.timelineDot, { backgroundColor: C.textFaint }]} />
              <Text style={styles.timelineLabel}>Service</Text>
            </View>
          </>
        )}
      </View>

      {/* Cancel Action */}
      {booking.status === 'confirmed' && (
        <TouchableOpacity style={styles.cancelChip} onPress={() => onCancel(booking.bookingId)}>
          <Ionicons name="trash-outline" size={13} color={C.red} />
          <Text style={styles.cancelChipText}>Cancel Booking</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

export default function BookingsScreen() {
  const [bookings, setBookings] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchBookings = async () => {
    try {
      const res = await fetch(`${BACKEND_URL}/api/bookings`);
      const data = await res.json();
      if (data.status === 'success') {
        setBookings(data.bookings);
      }
    } catch (e: any) {
      console.warn('Failed to fetch bookings:', e.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => { fetchBookings(); }, []);

  const handleCancel = async (bookingId: string) => {
    Alert.alert('Cancel Booking', 'Are you sure? The Antigravity fallback agent will attempt re-matching.', [
      { text: 'No', style: 'cancel' },
      {
        text: 'Yes, Cancel', style: 'destructive',
        onPress: async () => {
          try {
            await fetch(`${BACKEND_URL}/api/cancel`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ bookingId }),
            });
            setBookings(prev => prev.map(b => b.bookingId === bookingId ? { ...b, status: 'cancelled' } : b));
          } catch (e: any) {
            Alert.alert('Error', e.message);
          }
        }
      }
    ]);
  };

  const onRefresh = () => { setRefreshing(true); fetchBookings(); };

  const confirmed = bookings.filter(b => b.status === 'confirmed').length;
  const cancelled = bookings.filter(b => b.status === 'cancelled').length;

  return (
    <View style={styles.root}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>My Bookings</Text>
        <TouchableOpacity onPress={onRefresh}>
          <Ionicons name="refresh" size={20} color={C.accent} />
        </TouchableOpacity>
      </View>

      {/* Stats Row */}
      {bookings.length > 0 && (
        <View style={styles.statsRow}>
          <View style={styles.statItem}>
            <Text style={[styles.statNum, { color: C.green }]}>{confirmed}</Text>
            <Text style={styles.statLabel}>Confirmed</Text>
          </View>
          <View style={[styles.statDivider]} />
          <View style={styles.statItem}>
            <Text style={[styles.statNum, { color: C.red }]}>{cancelled}</Text>
            <Text style={styles.statLabel}>Cancelled</Text>
          </View>
          <View style={[styles.statDivider]} />
          <View style={styles.statItem}>
            <Text style={[styles.statNum, { color: C.amber }]}>{bookings.length}</Text>
            <Text style={styles.statLabel}>Total</Text>
          </View>
        </View>
      )}

      {/* List */}
      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator color={C.accent} size="large" />
          <Text style={styles.loadingText}>Fetching from Firebase...</Text>
        </View>
      ) : bookings.length === 0 ? (
        <View style={styles.center}>
          <Ionicons name="calendar-outline" size={60} color={C.textFaint} />
          <Text style={styles.emptyTitle}>No Bookings Yet</Text>
          <Text style={styles.emptyText}>Submit a service request to see bookings here</Text>
        </View>
      ) : (
        <ScrollView
          style={styles.list}
          contentContainerStyle={{ padding: 16, paddingTop: 10 }}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={C.accent} />}
          showsVerticalScrollIndicator={false}
        >
          {bookings.map((b, i) => (
            <BookingCard key={b.bookingId || i} booking={b} onCancel={handleCancel} />
          ))}
          <View style={{ height: 20 }} />
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.bg },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 18, paddingTop: 55, paddingBottom: 12, borderBottomWidth: 1, borderBottomColor: C.border },
  headerTitle: { fontSize: 22, fontWeight: '800', color: C.text },

  statsRow: { flexDirection: 'row', backgroundColor: C.surface, marginHorizontal: 16, marginTop: 14, borderRadius: 14, padding: 14, borderWidth: 1, borderColor: C.border },
  statItem: { flex: 1, alignItems: 'center' },
  statNum: { fontSize: 24, fontWeight: '800' },
  statLabel: { fontSize: 11, color: C.textDim, marginTop: 2 },
  statDivider: { width: 1, backgroundColor: C.border },

  list: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12, padding: 40 },
  loadingText: { color: C.textDim, marginTop: 8 },
  emptyTitle: { fontSize: 18, fontWeight: '700', color: C.textDim },
  emptyText: { fontSize: 14, color: C.textFaint, textAlign: 'center' },

  bookingCard: { backgroundColor: C.card, borderRadius: 16, padding: 16, marginBottom: 14, borderWidth: 1, borderColor: C.border },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  statusChip: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20 },
  statusText: { fontSize: 11, fontWeight: '800', letterSpacing: 0.5 },
  bookingId: { fontSize: 12, color: C.textFaint, fontFamily: 'monospace' },

  providerRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 12 },
  avatarSmall: { width: 40, height: 40, borderRadius: 20, backgroundColor: C.accentDim, justifyContent: 'center', alignItems: 'center' },
  avatarSmallText: { color: C.accent, fontSize: 13, fontWeight: '800' },
  providerNameText: { fontSize: 15, fontWeight: '700', color: C.text },
  serviceTypeText: { fontSize: 12, color: C.textDim },
  priceText: { fontSize: 15, fontWeight: '800', color: C.amber },

  detailsGrid: { gap: 6, marginBottom: 12 },
  detailItem: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  detailText: { fontSize: 12, color: C.textDim, flex: 1 },

  timelineRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 10 },
  timelineStep: { alignItems: 'center', gap: 4 },
  timelineDot: { width: 10, height: 10, borderRadius: 5 },
  timelineLabel: { fontSize: 9, color: C.textFaint, textTransform: 'uppercase' },
  timelineConnector: { flex: 1, height: 2, marginBottom: 14 },

  cancelChip: { flexDirection: 'row', alignItems: 'center', gap: 5, alignSelf: 'flex-end', backgroundColor: '#2A0A0A', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20 },
  cancelChipText: { color: C.red, fontSize: 12, fontWeight: '700' },
});
