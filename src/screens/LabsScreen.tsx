import React, { useState } from 'react';
import { Modal, Pressable, Text, TextInput, View } from 'react-native';
import { Alert } from '../alert';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import BackLink from '../components/BackLink';
import { IconAlert, IconFile } from '../components/Icons';
import LabReviewCard, { useLabReview } from '../components/LabReviewCard';
import Screen from '../components/Screen';
import {
  Button,
  DismissBackdrop,
  Empty,
  Field,
  Mosaic,
  MosaicTile,
  Muted,
  Row,
  SectionTitle,
  TileAction,
  TileLabel,
  TileValue,
} from '../components/ui';
import { deleteLabFile, labFileExists, openLabFile, pickLabFile, prettySize } from '../labs';
import { t } from '../i18n';
import { useKeyboardPad } from '../keyboard';
import { useStore } from '../store';
import { radius } from '../theme';
import { colors, themedStyles } from '../themeContext';
import { LabFile, LabNote } from '../types';
import { formatLong, todayKey } from '../utils';

/** '2026-10-26' → '26.10.2026' */
function dotted(key: string): string {
  const [y, m, d] = key.split('-');
  return `${d}.${m}.${y}`;
}

/** '26.10.2026' ya da '2026-10-26' → '2026-10-26'; okunamazsa undefined. */
function parseDate(text: string): string | undefined {
  const t = text.trim();
  let m = t.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (m) return `${m[1]}-${m[2]}-${m[3]}`;
  m = t.match(/^(\d{1,2})[./-](\d{1,2})[./-](\d{4})$/);
  if (!m) return undefined;
  const day = m[1].padStart(2, '0');
  const month = m[2].padStart(2, '0');
  if (Number(month) < 1 || Number(month) > 12 || Number(day) < 1 || Number(day) > 31) return undefined;
  return `${m[3]}-${month}-${day}`;
}

const withoutExt = (name: string) => name.replace(/\.[A-Za-z0-9]{1,5}$/, '');

/**
 * Tahliller. Kan tahlili dosyaları (PDF/fotoğraf) telefonda saklanır,
 * kaydın bilgileri buluta gider; notlar iki cihazda da görünür.
 *
 * "Dosya ekle" düğmesi ile "Not ekle" bağlantısı sayfanın iki ayrı
 * yerindeydi; ikisi de artık kendi sayısını gösteren kutucuğun içinde.
 */
export default function LabsScreen({ back }: { back: () => void }) {
  const { labFiles, labNotes, addLabFile, removeLabFile, addLabNote, updateLabNote, removeLabNote } =
    useStore();
  const insets = useSafeAreaInsets();
  const pad = useKeyboardPad(insets.bottom + 18);
  const review = useLabReview();

  const [pending, setPending] = useState<{ file: string; original: string; size?: number } | null>(
    null
  );
  const [name, setName] = useState('');
  const [date, setDate] = useState('');
  const [note, setNote] = useState('');

  const [noteEdit, setNoteEdit] = useState<LabNote | null>(null);
  const [noteTitle, setNoteTitle] = useState('');
  const [noteText, setNoteText] = useState('');

  const pick = async () => {
    try {
      const picked = await pickLabFile();
      if (!picked) return;
      setPending(picked);
      setName(withoutExt(picked.original));
      setDate(dotted(todayKey()));
      setNote('');
    } catch (e: any) {
      Alert.alert(t('app.labs.addFailed'), e?.message ?? t('app.labs.readFailed'));
    }
  };

  const saveFile = () => {
    if (!pending) return;
    const key = parseDate(date);
    if (!key) {
      Alert.alert(t('app.labs.badDate'), t('app.labs.badDateBody'));
      return;
    }
    const created = addLabFile({
      name: name.trim() || withoutExt(pending.original),
      date: key,
      file: pending.file,
      original: pending.original,
      size: pending.size,
      note: note.trim() || undefined,
    });
    setPending(null);
    // Tahlil yüklenince Mini hemen okuyup yorumunu yazar; öneriler onay bekler.
    review.run(created);
  };

  const cancelFile = () => {
    // Kullanıcı vazgeçti: kopyalanan dosyayı bırakmıyoruz.
    if (pending) {
      deleteLabFile({
        id: '',
        name: '',
        date: todayKey(),
        file: pending.file,
        addedAt: '',
      });
    }
    setPending(null);
  };

  const open = async (entry: LabFile) => {
    try {
      await openLabFile(entry);
    } catch (e: any) {
      Alert.alert(t('app.labs.openFailed'), e?.message ?? t('app.labs.openFailedBody'));
    }
  };

  const confirmRemoveFile = (entry: LabFile) => {
    Alert.alert(t('app.labs.deleteFile'), t('app.labs.deleteFileBody', { name: entry.name }), [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('common.delete'),
        style: 'destructive',
        onPress: () => {
          deleteLabFile(entry);
          removeLabFile(entry.id);
        },
      },
    ]);
  };

  const openNote = (n: LabNote | null) => {
    setNoteEdit(n ?? { id: '', title: '', text: '' });
    setNoteTitle(n?.title ?? '');
    setNoteText(n?.text ?? '');
  };

  const saveNote = () => {
    if (!noteTitle.trim()) {
      Alert.alert(t('app.labs.titleRequired'), t('app.labs.titleRequiredBody'));
      return;
    }
    if (noteEdit?.id) updateLabNote(noteEdit.id, { title: noteTitle.trim(), text: noteText.trim() });
    else addLabNote(noteTitle, noteText);
    setNoteEdit(null);
  };

  const confirmRemoveNote = (n: LabNote) => {
    Alert.alert(t('app.labs.deleteNote'), n.title, [
      { text: t('common.cancel'), style: 'cancel' },
      { text: t('common.delete'), style: 'destructive', onPress: () => removeLabNote(n.id) },
    ]);
  };

  return (
    <>
      <Screen
        doneBar
        title={t('app.labs.title')}
        subtitle={t('app.labs.subtitle', { files: labFiles.length, notes: labNotes.length })}
        right={<BackLink onPress={back} label={t('app.menu.dataHub')} />}
      >
        {/* Sayılar ve o sayıya ekleme yapan iş aynı kutucukta */}
        <Mosaic style={{ marginTop: 10 }}>
          <MosaicTile span="wide" tone="accent">
            <TileLabel>{t('app.labs.file')}</TileLabel>
            <TileValue unit={t('app.labs.fileUnit')}>{labFiles.length}</TileValue>
            <TileAction
              title={t('app.labs.addFile')}
              onPress={pick}
              accessibilityLabel={t('app.labs.addFileA11y')}
              style={{ marginTop: 4 }}
            />
          </MosaicTile>
          <MosaicTile span="narrow" tone="quiet">
            <TileLabel>{t('app.labs.note')}</TileLabel>
            <TileValue unit={t('app.labs.noteUnit')}>{labNotes.length}</TileValue>
            <TileAction
              title={t('app.labs.addNote')}
              tone="accent"
              onPress={() => openNote(null)}
              accessibilityLabel={t('app.labs.addNoteA11y')}
              style={{ marginTop: 4 }}
            />
          </MosaicTile>
          <MosaicTile span="full" tone="quiet">
            <Muted style={{ lineHeight: 19 }}>{t('app.labs.intro')}</Muted>
          </MosaicTile>
        </Mosaic>

        <SectionTitle>{t('app.labs.files')}</SectionTitle>
        {labFiles.length === 0 ? (
          <Empty text={t('app.labs.filesEmpty')} />
        ) : (
          <Mosaic>
            <MosaicTile span="full" style={s.listTile}>
              {labFiles.map((f) => {
                const here = labFileExists(f);
                return (
                  <React.Fragment key={f.id}>
                  <Pressable
                    onPress={() => (here ? open(f) : confirmRemoveFile(f))}
                    onLongPress={() => confirmRemoveFile(f)}
                    accessibilityRole="button"
                    accessibilityLabel={`${f.name}, ${formatLong(f.date)}${
                      here ? '' : t('app.labs.missingA11y')
                    }`}
                    accessibilityHint={
                      here ? t('app.labs.fileHint') : t('app.labs.fileMissingHint')
                    }
                    style={({ pressed }) => [s.row, pressed && { opacity: 0.6 }]}
                  >
                    <View style={s.icon}>
                      {here ? (
                        <IconFile color={colors.textDim} size={20} />
                      ) : (
                        <IconAlert color={colors.warn} size={20} />
                      )}
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={s.fileName}>{f.name}</Text>
                      <Text style={s.fileMeta}>
                        {formatLong(f.date)}
                        {f.size ? ` · ${prettySize(f.size)}` : ''}
                      </Text>
                      {f.note ? <Text style={s.fileNote}>{f.note}</Text> : null}
                      {!here ? (
                        <Text style={s.missing}>{t('app.labs.missing')}</Text>
                      ) : null}
                    </View>
                    <Text style={s.chev}>{here ? '↗' : '›'}</Text>
                  </Pressable>
                  {/* Mini yorumu: dosya eklenince kendiliğinden yazılır, öneriler onayla uygulanır */}
                  <LabReviewCard entry={f} state={review} available={here} />
                  </React.Fragment>
                );
              })}
            </MosaicTile>
          </Mosaic>
        )}
        {labFiles.length > 0 && (
          <Muted style={{ marginTop: 8, textAlign: 'center' }}>
            {t('app.labs.filesTip')}
          </Muted>
        )}

        <SectionTitle>{t('app.labs.notes')}</SectionTitle>
        {labNotes.length === 0 ? (
          <Empty text={t('app.labs.notesEmpty')} />
        ) : (
          <Mosaic>
            {labNotes.map((n, k) => (
              <MosaicTile
                key={n.id}
                span={k % 3 === 0 ? 'full' : 'half'}
                style={{ justifyContent: 'flex-start' }}
              >
                {/* Dokun → düzenle, uzun bas → sil (eski davranış); ayrıca
                    ekran okuyucuyla da erişilebilir açık bir Sil düğmesi var. */}
                <Pressable
                  onPress={() => openNote(n)}
                  onLongPress={() => confirmRemoveNote(n)}
                  accessibilityRole="button"
                  accessibilityLabel={t('app.labs.editNoteA11y', { title: n.title })}
                  accessibilityHint={t('app.labs.noteHint')}
                  style={({ pressed }) => [pressed && { opacity: 0.6 }]}
                >
                  <Text style={s.noteTitle}>{n.title}</Text>
                  {n.text ? <Muted style={{ marginTop: 3 }}>{n.text}</Muted> : null}
                </Pressable>
                <TileAction
                  title={t('common.delete')}
                  tone="quiet"
                  onPress={() => confirmRemoveNote(n)}
                  accessibilityLabel={t('app.labs.deleteNoteA11y', { title: n.title })}
                  style={{ alignSelf: 'flex-start', marginTop: 8 }}
                />
              </MosaicTile>
            ))}
          </Mosaic>
        )}
        {labNotes.length > 0 && (
          <Muted style={{ marginTop: 8, textAlign: 'center' }}>
            {t('app.labs.notesTip')}
          </Muted>
        )}

        <Muted style={{ marginTop: 18, color: colors.textFaint, lineHeight: 18 }}>
          {t('app.labs.disclaimer')}
        </Muted>
      </Screen>

      {/* Dosya eklendikten sonra ad ve tarih */}
      <Modal visible={pending != null} animationType="slide" transparent onRequestClose={cancelFile}>
        <View style={s.modalBg}>
          <DismissBackdrop />
          <View style={[s.modalCard, { paddingBottom: pad }]}>
            <Text style={s.modalTitle}>{t('app.labs.fileInfo')}</Text>
            <Muted>{pending?.original}</Muted>

            <View style={{ marginTop: 16 }}>
              <Field
                label={t('app.settings.name')}
                value={name}
                onChangeText={setName}
                placeholder={t('app.labs.namePlaceholder')}
              />
            </View>
            <View style={{ marginTop: 12 }}>
              <Field label={t('app.labs.date')} value={date} onChangeText={setDate} placeholder="26.10.2026" />
            </View>
            <View style={{ marginTop: 12 }}>
              <Field
                label={t('app.labs.noteOptional')}
                value={note}
                onChangeText={setNote}
                placeholder={t('app.labs.notePlaceholder')}
              />
            </View>

            <Row style={{ marginTop: 18 }}>
              <Button title={t('common.cancel')} variant="ghost" onPress={cancelFile} style={{ flex: 1 }} />
              <Button title={t('common.save')} onPress={saveFile} style={{ flex: 1.2 }} />
            </Row>
          </View>
        </View>
      </Modal>

      {/* Not ekle / düzenle */}
      <Modal visible={noteEdit != null} animationType="slide" transparent onRequestClose={() => setNoteEdit(null)}>
        <View style={s.modalBg}>
          <DismissBackdrop />
          <View style={[s.modalCard, { paddingBottom: pad }]}>
            <Text style={s.modalTitle}>{noteEdit?.id ? t('app.labs.editNote') : t('app.labs.newNote')}</Text>

            <View style={{ marginTop: 14 }}>
              <Field
                label={t('app.labs.noteTitle')}
                value={noteTitle}
                onChangeText={setNoteTitle}
                placeholder={t('app.labs.noteTitlePlaceholder')}
              />
            </View>
            <Text style={s.label}>{t('app.labs.noteBody')}</Text>
            <View style={s.textArea}>
              <TextInput
                value={noteText}
                onChangeText={setNoteText}
                multiline
                textAlignVertical="top"
                placeholder={t('app.labs.noteBodyPlaceholder')}
                placeholderTextColor={colors.textFaint}
                accessibilityLabel={t('app.labs.noteBodyA11y')}
                style={s.textAreaInput}
              />
            </View>

            <Row style={{ marginTop: 18 }}>
              <Button title={t('common.cancel')} variant="ghost" onPress={() => setNoteEdit(null)} style={{ flex: 1 }} />
              <Button title={t('common.save')} onPress={saveNote} style={{ flex: 1.2 }} />
            </Row>
            {noteEdit?.id ? (
              <Button
                title={t('app.labs.deleteThisNote')}
                variant="danger"
                onPress={() => {
                  const n = noteEdit;
                  setNoteEdit(null);
                  if (n) confirmRemoveNote(n);
                }}
                style={{ marginTop: 10 }}
              />
            ) : null}
          </View>
        </View>
      </Modal>
    </>
  );
}

const s = themedStyles((colors) => ({
  listTile: { padding: 6, justifyContent: 'flex-start', gap: 0 },
  // Satır araları çizgiyle değil, dokunulabilir yüzeyin payıyla ayrılıyor
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    borderRadius: radius.sm,
  },
  icon: { width: 22, alignItems: 'center' },
  fileName: { color: colors.text, fontSize: 14.5, fontWeight: '700' },
  fileMeta: { color: colors.textFaint, fontSize: 11.5, marginTop: 3 },
  fileNote: { color: colors.textDim, fontSize: 12, marginTop: 4 },
  missing: { color: colors.warn, fontSize: 11, marginTop: 4 },
  chev: { color: colors.textFaint, fontSize: 18 },
  noteTitle: { color: colors.text, fontSize: 14, fontWeight: '700' },
  modalBg: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'flex-end' },
  modalCard: {
    backgroundColor: colors.card,
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    padding: 18,
    maxHeight: '90%',
    borderTopWidth: 1,
    borderColor: colors.border,
  },
  modalTitle: { color: colors.text, fontSize: 18, fontWeight: '800', marginBottom: 4 },
  label: {
    color: colors.textDim,
    fontSize: 12,
    fontWeight: '600',
    marginTop: 14,
    marginBottom: 6,
    letterSpacing: 0.3,
  },
  textArea: {
    backgroundColor: colors.bgElevated,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.sm,
    padding: 10,
  },
  textAreaInput: { minHeight: 90, color: colors.text, fontSize: 14, lineHeight: 20 },
}));
