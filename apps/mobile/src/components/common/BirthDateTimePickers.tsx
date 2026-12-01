import React, { useState, useMemo, useEffect } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  SafeAreaView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../theme/colors';
import { useLanguage } from '../../context/LanguageContext';

const MONTH_LABELS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

interface BirthDateCalendarModalProps {
  visible: boolean;
  value: string; // YYYY-MM-DD
  onSelect: (isoDate: string) => void;
  onClose: () => void;
}

export const BirthDateCalendarModal: React.FC<BirthDateCalendarModalProps> = ({
  visible,
  value,
  onSelect,
  onClose,
}) => {
  const { t } = useLanguage();
  const currentYear = new Date().getFullYear();

  const parseInitial = () => {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec((value || '').trim());
    if (match) {
      return {
        y: Math.min(currentYear, Math.max(1930, Number(match[1]))),
        m: Math.min(11, Math.max(0, Number(match[2]) - 1)),
        d: Math.min(31, Math.max(1, Number(match[3]))),
      };
    }
    return { y: 1995, m: 8, d: 25 };
  };

  const [year, setYear] = useState(1995);
  const [month, setMonth] = useState(8);
  const [day, setDay] = useState(25);
  const [showYearPicker, setShowYearPicker] = useState(false);

  useEffect(() => {
    if (visible) {
      const init = parseInitial();
      setYear(init.y);
      setMonth(init.m);
      setDay(init.d);
      setShowYearPicker(false);
    }
  }, [visible, value]);

  const years = useMemo(() => {
    const list: number[] = [];
    for (let y = currentYear; y >= 1930; y--) {
      list.push(y);
    }
    return list;
  }, [currentYear]);

  const daysInMonth = useMemo(() => new Date(year, month + 1, 0).getDate(), [year, month]);
  const firstWeekday = useMemo(() => new Date(year, month, 1).getDay(), [year, month]);

  const calendarCells = useMemo(() => {
    const cells: Array<number | null> = [];
    for (let i = 0; i < firstWeekday; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) cells.push(d);
    return cells;
  }, [daysInMonth, firstWeekday]);

  const clampedDay = Math.min(day, daysInMonth);

  const handleConfirm = () => {
    const today = new Date();
    const chosen = new Date(year, month, clampedDay);
    const finalDate = chosen > today ? today : chosen;
    const yyyy = finalDate.getFullYear();
    const mm = String(finalDate.getMonth() + 1).padStart(2, '0');
    const dd = String(finalDate.getDate()).padStart(2, '0');
    onSelect(`${yyyy}-${mm}-${dd}`);
    onClose();
  };

  return (
    <Modal visible={visible} animationType="fade" transparent onRequestClose={onClose}>
      <View style={styles.overlay}>
        <SafeAreaView style={styles.modalWrap}>
          <View style={styles.card}>
            {/* Header */}
            <View style={styles.header}>
              <View>
                <Text style={styles.title}>{t('cal_title')}</Text>
                <Text style={styles.previewSub}>
                  {String(clampedDay).padStart(2, '0')} {MONTH_LABELS[month]} {year}
                </Text>
              </View>
              <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
                <Ionicons name="close" size={20} color={colors.textPrimary} />
              </TouchableOpacity>
            </View>

            {/* Year & Month Switch Bar */}
            <View style={styles.controlsRow}>
              <TouchableOpacity
                style={styles.yearBtn}
                onPress={() => setShowYearPicker(!showYearPicker)}
              >
                <Text style={styles.yearBtnText}>
                  {t('cal_year')}: {year}
                </Text>
                <Ionicons
                  name={showYearPicker ? 'chevron-up' : 'chevron-down'}
                  size={15}
                  color={colors.primary}
                />
              </TouchableOpacity>

              <View style={styles.monthNavRow}>
                <TouchableOpacity
                  style={styles.navIconBtn}
                  onPress={() => {
                    if (month === 0) {
                      setMonth(11);
                      setYear((y) => Math.max(1930, y - 1));
                    } else {
                      setMonth((m) => m - 1);
                    }
                  }}
                >
                  <Ionicons name="chevron-back" size={18} color={colors.primary} />
                </TouchableOpacity>
                <Text style={styles.monthTitle}>
                  {MONTH_LABELS[month]} {year}
                </Text>
                <TouchableOpacity
                  style={styles.navIconBtn}
                  onPress={() => {
                    if (month === 11) {
                      setMonth(0);
                      setYear((y) => Math.min(currentYear, y + 1));
                    } else {
                      setMonth((m) => m + 1);
                    }
                  }}
                >
                  <Ionicons name="chevron-forward" size={18} color={colors.primary} />
                </TouchableOpacity>
              </View>
            </View>

            {showYearPicker ? (
              <ScrollView style={styles.yearGridScroll} showsVerticalScrollIndicator>
                <View style={styles.yearGrid}>
                  {years.map((yr) => (
                    <TouchableOpacity
                      key={yr}
                      style={[styles.yearCell, yr === year && styles.yearCellActive]}
                      onPress={() => {
                        setYear(yr);
                        setShowYearPicker(false);
                      }}
                    >
                      <Text style={[styles.yearCellText, yr === year && styles.yearCellTextActive]}>
                        {yr}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </ScrollView>
            ) : (
              <>
                {/* Quick Month Chips */}
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.monthStrip}>
                  {MONTH_LABELS.map((mLabel, idx) => (
                    <TouchableOpacity
                      key={mLabel}
                      onPress={() => setMonth(idx)}
                      style={[styles.monthChip, month === idx && styles.monthChipActive]}
                    >
                      <Text style={[styles.monthChipText, month === idx && styles.monthChipTextActive]}>
                        {mLabel}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>

                {/* Weekday Headers */}
                <View style={styles.weekRow}>
                  {WEEKDAYS.map((w) => (
                    <Text key={w} style={styles.weekText}>
                      {w}
                    </Text>
                  ))}
                </View>

                {/* Day Calendar Grid */}
                <View style={styles.dayGrid}>
                  {calendarCells.map((cellDay, index) => {
                    if (!cellDay) {
                      return <View key={`empty-${index}`} style={styles.dayCell} />;
                    }
                    const selected = cellDay === clampedDay;
                    return (
                      <TouchableOpacity
                        key={`day-${cellDay}`}
                        style={[styles.dayCell, selected && styles.dayCellSelected]}
                        onPress={() => setDay(cellDay)}
                      >
                        <Text style={[styles.dayCellText, selected && styles.dayCellTextSelected]}>
                          {cellDay}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </>
            )}

            <View style={styles.footerRow}>
              <TouchableOpacity style={styles.cancelBtn} onPress={onClose}>
                <Text style={styles.cancelBtnText}>{t('common_cancel')}</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.confirmBtn} onPress={handleConfirm}>
                <Ionicons name="checkmark-circle" size={16} color="#FFF8EC" />
                <Text style={styles.confirmBtnText}>{t('cal_confirm')}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </SafeAreaView>
      </View>
    </Modal>
  );
};

interface BirthTimePickerModalProps {
  visible: boolean;
  value: string; // HH:mm (24h)
  onSelect: (time24: string) => void;
  onClose: () => void;
}

export const BirthTimePickerModal: React.FC<BirthTimePickerModalProps> = ({
  visible,
  value,
  onSelect,
  onClose,
}) => {
  const { t } = useLanguage();

  const parseInitial = () => {
    const match = /^(\d{1,2}):(\d{2})$/.exec((value || '').trim());
    if (match) {
      const h24 = Math.min(23, Math.max(0, Number(match[1])));
      const m = Math.min(59, Math.max(0, Number(match[2])));
      const period: 'AM' | 'PM' = h24 >= 12 ? 'PM' : 'AM';
      const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
      return { h12, m, period };
    }
    return { h12: 7, m: 15, period: 'AM' as const };
  };

  const [hour12, setHour12] = useState(7);
  const [minute, setMinute] = useState(15);
  const [period, setPeriod] = useState<'AM' | 'PM'>('AM');

  useEffect(() => {
    if (visible) {
      const init = parseInitial();
      setHour12(init.h12);
      setMinute(init.m);
      setPeriod(init.period);
    }
  }, [visible, value]);

  const to24Hour = () => {
    let h24 = hour12 % 12;
    if (period === 'PM') h24 += 12;
    return `${String(h24).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
  };

  const hours12 = [12, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
  const minuteSteps = [0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55];

  return (
    <Modal visible={visible} animationType="fade" transparent onRequestClose={onClose}>
      <View style={styles.overlay}>
        <SafeAreaView style={styles.modalWrap}>
          <View style={styles.card}>
            <View style={styles.header}>
              <View>
                <Text style={styles.title}>{t('time_title')}</Text>
                <Text style={styles.previewSub}>
                  {String(hour12).padStart(2, '0')}:{String(minute).padStart(2, '0')} {period} (24h: {to24Hour()})
                </Text>
              </View>
              <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
                <Ionicons name="close" size={20} color={colors.textPrimary} />
              </TouchableOpacity>
            </View>

            {/* AM / PM Switch */}
            <View style={styles.ampmRow}>
              {(['AM', 'PM'] as const).map((p) => (
                <TouchableOpacity
                  key={p}
                  onPress={() => setPeriod(p)}
                  style={[styles.ampmBtn, period === p && styles.ampmBtnActive]}
                >
                  <Text style={[styles.ampmText, period === p && styles.ampmTextActive]}>{p}</Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={styles.sectionLabel}>{t('time_hour')}</Text>
            <View style={styles.numGrid}>
              {hours12.map((h) => (
                <TouchableOpacity
                  key={h}
                  onPress={() => setHour12(h)}
                  style={[styles.numCell, hour12 === h && styles.numCellActive]}
                >
                  <Text style={[styles.numCellText, hour12 === h && styles.numCellTextActive]}>
                    {String(h).padStart(2, '0')}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <View style={styles.minuteHeaderRow}>
              <Text style={styles.sectionLabel}>
                {t('time_minute')}: {String(minute).padStart(2, '0')}
              </Text>
              <View style={styles.fineBtnRow}>
                <TouchableOpacity
                  style={styles.fineBtn}
                  onPress={() => setMinute((m) => (m === 0 ? 59 : m - 1))}
                >
                  <Text style={styles.fineBtnText}>-1 min</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.fineBtn}
                  onPress={() => setMinute((m) => (m === 59 ? 0 : m + 1))}
                >
                  <Text style={styles.fineBtnText}>+1 min</Text>
                </TouchableOpacity>
              </View>
            </View>

            <View style={styles.numGrid}>
              {minuteSteps.map((m) => (
                <TouchableOpacity
                  key={m}
                  onPress={() => setMinute(m)}
                  style={[styles.numCell, minute === m && styles.numCellActive]}
                >
                  <Text style={[styles.numCellText, minute === m && styles.numCellTextActive]}>
                    :{String(m).padStart(2, '0')}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <View style={styles.footerRow}>
              <TouchableOpacity style={styles.cancelBtn} onPress={onClose}>
                <Text style={styles.cancelBtnText}>{t('common_cancel')}</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.confirmBtn}
                onPress={() => {
                  onSelect(to24Hour());
                  onClose();
                }}
              >
                <Ionicons name="checkmark-circle" size={16} color="#FFF8EC" />
                <Text style={styles.confirmBtnText}>{t('time_confirm')}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </SafeAreaView>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(20, 12, 6, 0.58)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  modalWrap: {
    width: '100%',
    maxWidth: 380,
  },
  card: {
    backgroundColor: '#FFFDF8',
    borderRadius: 20,
    padding: 16,
    borderWidth: 1.5,
    borderColor: '#E8CFA2',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  title: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.primary,
  },
  previewSub: {
    fontSize: 13,
    fontWeight: '700',
    color: '#B45309',
    marginTop: 2,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#F6ECDC',
    alignItems: 'center',
    justifyContent: 'center',
  },
  controlsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  yearBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#FFF4E0',
    borderWidth: 1,
    borderColor: '#E8CFA2',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
  },
  yearBtnText: {
    fontSize: 12,
    fontWeight: '800',
    color: colors.primary,
  },
  monthNavRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  navIconBtn: {
    width: 28,
    height: 28,
    borderRadius: 8,
    backgroundColor: '#FFF4E0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  monthTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: colors.textPrimary,
    minWidth: 74,
    textAlign: 'center',
  },
  yearGridScroll: {
    maxHeight: 230,
    marginBottom: 10,
  },
  yearGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  yearCell: {
    width: '23%',
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#EADEC9',
    backgroundColor: '#FFF9F0',
    alignItems: 'center',
  },
  yearCellActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  yearCellText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  yearCellTextActive: {
    color: '#FFF8EC',
  },
  monthStrip: {
    marginBottom: 10,
  },
  monthChip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#EADEC9',
    marginRight: 6,
    backgroundColor: '#FFF9F0',
  },
  monthChipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  monthChipText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.textSecondary,
  },
  monthChipTextActive: {
    color: '#FFF8EC',
  },
  weekRow: {
    flexDirection: 'row',
    marginBottom: 4,
  },
  weekText: {
    width: '14.28%',
    textAlign: 'center',
    fontSize: 11,
    fontWeight: '700',
    color: '#9CA3AF',
  },
  dayGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 10,
  },
  dayCell: {
    width: '14.28%',
    aspectRatio: 1,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 10,
  },
  dayCellSelected: {
    backgroundColor: colors.primary,
  },
  dayCellText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  dayCellTextSelected: {
    color: '#FFF8EC',
  },
  ampmRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 12,
  },
  ampmBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#EADEC9',
    backgroundColor: '#FFF9F0',
    alignItems: 'center',
  },
  ampmBtnActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  ampmText: {
    fontSize: 13,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  ampmTextActive: {
    color: '#FFF8EC',
  },
  sectionLabel: {
    fontSize: 12,
    fontWeight: '800',
    color: colors.textPrimary,
    marginBottom: 6,
  },
  numGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 12,
  },
  numCell: {
    width: '23%',
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#EADEC9',
    backgroundColor: '#FFF9F0',
    alignItems: 'center',
  },
  numCellActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  numCellText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  numCellTextActive: {
    color: '#FFF8EC',
  },
  minuteHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  fineBtnRow: {
    flexDirection: 'row',
    gap: 6,
  },
  fineBtn: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    backgroundColor: '#FFF4E0',
    borderWidth: 1,
    borderColor: '#E8CFA2',
  },
  fineBtnText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.primary,
  },
  footerRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 6,
  },
  cancelBtn: {
    flex: 1,
    paddingVertical: 11,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#EADEC9',
    alignItems: 'center',
  },
  cancelBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.textSecondary,
  },
  confirmBtn: {
    flex: 1.5,
    paddingVertical: 11,
    borderRadius: 12,
    backgroundColor: colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  confirmBtnText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#FFF8EC',
  },
});
