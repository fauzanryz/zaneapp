import { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Modal, Platform, Pressable, ScrollView, TextInput, View } from 'react-native';
import { KeyboardAvoidingView } from '@/components/ui/keyboard-avoid';
import { SymbolView } from '@/components/ui/icon';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import type { ScrollViewInstance } from 'react-native';
import { TransactionForm } from '@/components/finance/transaction-form';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Notice } from '@/components/ui/notice';
import { AmbientBackground } from '@/components/ui/ambient-background';
import { Skeleton } from '@/components/ui/skeleton';
import { useAuth } from '@/contexts/use-auth';
import { subscribeUserRealtime } from '@/lib/realtime';
import {
  confirmAssistantEventProposal,
  confirmAssistantTaskProposal,
  confirmAssistantTransaction,
  createAssistantConversation,
  declineAssistantProposal,
  deleteAssistantConversation,
  getProposalCategoryId,
  loadAssistantConversations,
  loadAssistantMessages,
  loadOrCreateAssistantConversation,
  sendAssistantMessage,
  toAssistantDraft,
} from '@/features/assistant/assistant-service';
import type { AssistantConversation } from '@/features/assistant/assistant-service';
import { isPlannerProposal } from '@/features/assistant/types';
import type { AssistantMessage } from '@/features/assistant/types';
import { formatIDR } from '@/features/finance/format';
import { loadFinanceOptions } from '@/features/finance/finance-service';
import type { FinanceOptions } from '@/features/finance/finance-service';
import type { TransactionDraft } from '@/features/finance/types';

import { Text } from '@/components/ui/text';
const SUGGESTIONS: string[] = [
  'Catat beli nasi 25rb',
  'Ringkasan pengeluaran bulan ini',
  'Usul agenda rapat besok jam 9',
];

function getErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : 'Asisten AI gagal memproses permintaan.';
}

function formatMessageTime(iso: string) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return '';
  }
  return `${String(date.getHours()).padStart(2, '0')}.${String(date.getMinutes()).padStart(2, '0')}`;
}

function formatConversationTime(iso: string) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return '';
  }
  return date.toLocaleString('id-ID', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  });
}

function formatProposalDate(dateKey: string) {
  const [year, month, day] = dateKey.split('-');
  return `${day}/${month}/${year}`;
}

export default function AssistantScreen() {
  const { session } = useAuth();
  const userId = session?.user.id;
  const insets = useSafeAreaInsets();
  const [showDisclosure, setShowDisclosure] = useState(false);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [messages, setMessages] = useState<AssistantMessage[]>([]);
  const [financeOptions, setFinanceOptions] = useState<FinanceOptions | null>(null);
  const [prompt, setPrompt] = useState('');
  const [composerFocused, setComposerFocused] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isSending, setIsSending] = useState(false);
  const [busyProposalId, setBusyProposalId] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [conversations, setConversations] = useState<AssistantConversation[]>([]);
  const [isHistoryLoading, setIsHistoryLoading] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [editingProposal, setEditingProposal] = useState<{
    message: AssistantMessage;
    draft: TransactionDraft;
  } | null>(null);
  const scrollViewRef = useRef<ScrollViewInstance | null>(null);

  useEffect(() => {
    if (!userId || !conversationId) {
      return;
    }
    let timer: ReturnType<typeof setTimeout> | null = null;
    const unsubscribe = subscribeUserRealtime(userId, () => {
      if (isSending) {
        return;
      }
      if (timer) {
        clearTimeout(timer);
      }
      timer = setTimeout(() => {
        void loadAssistantMessages(conversationId)
          .then((loaded) => setMessages(loaded))
          .catch(() => undefined);
      }, 800);
    });
    return () => {
      if (timer) {
        clearTimeout(timer);
      }
      unsubscribe();
    };
  }, [conversationId, isSending, userId]);

  useEffect(() => {
    let isMounted = true;

    void Promise.resolve()
      .then(async () => {
        const id = await loadOrCreateAssistantConversation();
        const [loadedMessages, options] = await Promise.all([
          loadAssistantMessages(id),
          loadFinanceOptions(),
        ]);
        if (isMounted) {
          setConversationId(id);
          setMessages(loadedMessages);
          setFinanceOptions(options);
          setError(null);
        }
      })
      .catch((loadError: unknown) => {
        if (isMounted) {
          setError(getErrorMessage(loadError));
        }
      })
      .finally(() => {
        if (isMounted) {
          setIsLoading(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, []);

  const activeWallets = useMemo(
    () => financeOptions?.wallets.filter((wallet) => !wallet.isArchived) ?? [],
    [financeOptions]
  );
  const defaultWalletId = activeWallets[0]?.id ?? '';

  function scrollToBottom() {
    scrollViewRef.current?.scrollToEnd?.({ animated: true });
  }

  useEffect(() => {
    scrollToBottom();
  }, [isSending, messages]);

  async function submitMessage() {
    const text = prompt.trim();
    if (!text || text.length > 1000 || isSending || !financeOptions) {
      return;
    }

    setIsSending(true);
    setError(null);
    setNotice(null);
    setPrompt('');
    const pendingId = `pending-${Date.now()}`;
    const pendingMessage: AssistantMessage = {
      id: pendingId,
      requestId: pendingId,
      role: 'user',
      content: text,
      proposal: null,
      proposalStatus: 'not_applicable',
      transactionId: null,
      createdAt: new Date().toISOString(),
    };
    setMessages((current) => [...current, pendingMessage]);
    try {
      const id = conversationId ?? (await loadOrCreateAssistantConversation());
      setConversationId(id);
      const exchange = await sendAssistantMessage(id, text);
      setMessages((current) => [
        ...current.filter((message) => message.id !== pendingId),
        exchange.userMessage,
        exchange.assistantMessage,
      ]);
    } catch (sendError) {
      setError(getErrorMessage(sendError));
      setMessages((current) => current.filter((message) => message.id !== pendingId));
      setPrompt((current) => (current.length > 0 ? current : text));
    } finally {
      setIsSending(false);
    }
  }

  async function saveProposal(draft: TransactionDraft, messageId?: string) {
    if (!messageId) {
      throw new Error('Usulan transaksi tidak ditemukan.');
    }
    const transactionId = await confirmAssistantTransaction(messageId, draft);
    setMessages((current) =>
      current.map((message) =>
        message.id === messageId
          ? {
              ...message,
              proposalStatus: 'confirmed',
              transactionId,
            }
          : message
      )
    );
    setEditingProposal(null);
    setNotice('Transaksi berhasil dicatat setelah konfirmasi.');
  }

  async function rejectProposal(messageId: string) {
    setBusyProposalId(messageId);
    setError(null);
    try {
      await declineAssistantProposal(messageId);
      setMessages((current) =>
        current.map((message) =>
          message.id === messageId
            ? { ...message, proposalStatus: 'declined' }
            : message
        )
      );
      setNotice('Usulan transaksi ditolak dan tidak disimpan.');
    } catch (rejectError) {
      setError(getErrorMessage(rejectError));
    } finally {
      setBusyProposalId(null);
    }
  }

  function openProposal(message: AssistantMessage) {
    const proposal = message.proposal;
    if (
      !proposal ||
      message.proposalStatus !== 'pending' ||
      !defaultWalletId ||
      isPlannerProposal(proposal)
    ) {
      return;
    }
    const categoryId = getProposalCategoryId(proposal, financeOptions?.categories ?? []);
    setEditingProposal({
      message,
      draft: toAssistantDraft(proposal, defaultWalletId, categoryId),
    });
  }

  async function removeHistory() {
    if (!conversationId) {
      return;
    }
    setIsDeleting(true);
    setError(null);
    setNotice(null);
    try {
      await deleteAssistantConversation(conversationId);
      const nextId = await createAssistantConversation();
      setConversationId(nextId);
      setMessages([]);
      setNotice('Riwayat percakapan dihapus. Transaksi yang sudah dikonfirmasi tetap tersimpan.');
    } catch (deleteError) {
      setError(getErrorMessage(deleteError));
    } finally {
      setIsDeleting(false);
    }
  }

  function confirmRemoveHistory() {
    const message =
      'Semua pesan dan usulan di riwayat ini dihapus permanen. Transaksi yang sudah dikonfirmasi tetap ada di Keuangan.';
    if (Platform.OS === 'web') {
      if (globalThis.confirm('Hapus seluruh riwayat?\n\n' + message)) {
        void removeHistory();
      }
      return;
    }
    Alert.alert('Hapus seluruh riwayat?', message, [
      { text: 'Batal', style: 'cancel' },
      { text: 'Hapus', style: 'destructive', onPress: () => void removeHistory() },
    ]);
  }

  async function openHistory() {
    setHistoryOpen(true);
    setIsHistoryLoading(true);
    try {
      setConversations(await loadAssistantConversations());
    } catch (loadError) {
      setError(getErrorMessage(loadError));
    } finally {
      setIsHistoryLoading(false);
    }
  }

  function selectConversation(conversation: AssistantConversation) {
    setHistoryOpen(false);
    if (conversation.id === conversationId) {
      return;
    }
    setConversationId(conversation.id);
    setMessages([]);
    setNotice(null);
    setError(null);
    setIsLoading(true);
    void loadAssistantMessages(conversation.id)
      .then((loaded) => setMessages(loaded))
      .catch((loadError: unknown) => setError(getErrorMessage(loadError)))
      .finally(() => setIsLoading(false));
  }

  function confirmRemoveConversation(conversation: AssistantConversation) {
    const run = async () => {
      try {
        await deleteAssistantConversation(conversation.id);
        setConversations((current) => current.filter((item) => item.id !== conversation.id));
        if (conversation.id === conversationId) {
          const nextId = await createAssistantConversation();
          setConversationId(nextId);
          setMessages([]);
        }
      } catch (deleteError) {
        setError(getErrorMessage(deleteError));
      }
    };
    if (Platform.OS === 'web') {
      if (globalThis.confirm('Hapus percakapan ini? Semua pesan di dalamnya dihapus permanen.')) {
        void run();
      }
      return;
    }
    Alert.alert('Hapus percakapan?', 'Semua pesan dan usulan di percakapan ini dihapus permanen.', [
      { text: 'Batal', style: 'cancel' },
      { text: 'Hapus', style: 'destructive', onPress: () => void run() },
    ]);
  }

  async function startNewConversation() {
    if (messages.length === 0) {
      setNotice('Percakapan ini masih kosong.');
      return;
    }
    setIsCreating(true);
    setError(null);
    setNotice(null);
    try {
      const id = await createAssistantConversation();
      setConversationId(id);
      setMessages([]);
      setNotice('Percakapan baru siap dipakai.');
    } catch (createError) {
      setError(getErrorMessage(createError));
    } finally {
      setIsCreating(false);
    }
  }

  async function saveTaskProposal(message: AssistantMessage) {
    const proposal = message.proposal;
    if (!proposal || !isPlannerProposal(proposal) || proposal.kind !== 'task') {
      return;
    }
    setBusyProposalId(message.id);
    setError(null);
    setNotice(null);
    try {
      await confirmAssistantTaskProposal(message.id, proposal);
      setMessages((current) =>
        current.map((item) =>
          item.id === message.id ? { ...item, proposalStatus: 'confirmed' } : item
        )
      );
      setNotice('Tugas berhasil disimpan ke Planner.');
    } catch (saveError) {
      setError(getErrorMessage(saveError));
    } finally {
      setBusyProposalId(null);
    }
  }

  async function saveEventProposal(message: AssistantMessage) {
    const proposal = message.proposal;
    if (!proposal || !isPlannerProposal(proposal) || proposal.kind !== 'event') {
      return;
    }
    setBusyProposalId(message.id);
    setError(null);
    setNotice(null);
    try {
      await confirmAssistantEventProposal(message.id, proposal);
      setMessages((current) =>
        current.map((item) =>
          item.id === message.id ? { ...item, proposalStatus: 'confirmed' } : item
        )
      );
      setNotice('Agenda berhasil disimpan ke Planner.');
    } catch (saveError) {
      setError(getErrorMessage(saveError));
    } finally {
      setBusyProposalId(null);
    }
  }

  function renderMessage(message: AssistantMessage) {
    const isProposalBusy =
      busyProposalId === message.id || isSending;
    const isUser = message.role === 'user';
    return (
      <View
        className={`gap-2 ${isUser ? 'max-w-[85%] self-end rounded-2xl rounded-br-md bg-primary px-4 py-2.5' : 'w-full self-start'}`}
        key={message.id}>
        {isUser ? (
          <View className="gap-1">
            <Text className="text-[15px] leading-6 text-primary-foreground">{message.content}</Text>
            <Text className="self-end text-[10px] text-primary-foreground/70">
              {formatMessageTime(message.createdAt)}
            </Text>
          </View>
        ) : (
          <View className="flex-row items-start gap-2.5">
            <View className="mt-1 h-8 w-8 items-center justify-center rounded-full border border-border bg-card">
              <SymbolView
                name={{ ios: 'sparkles', android: 'auto_awesome', web: 'auto_awesome' }}
                size={16}
                tintColor="#0F2F52"
              />
            </View>
            <View
              className="min-w-0 flex-1 gap-2 rounded-2xl rounded-tl-md border border-border bg-card px-4 py-3"
              style={{
                elevation: 1,
                shadowColor: '#1F2933',
                shadowOffset: { width: 0, height: 2 },
                shadowOpacity: 0.05,
                shadowRadius: 8,
              }}>
              <Text className="text-[15px] leading-6 text-foreground">{message.content}</Text>
              <Text className="text-[10px] text-muted-foreground">
                {formatMessageTime(message.createdAt)}
              </Text>
            </View>
          </View>
        )}

        {message.proposal ? (
          isPlannerProposal(message.proposal) ? (
            <View className="gap-2 rounded-2xl border border-border bg-card p-4">
              <View className="flex-row items-center justify-between gap-2">
                <Text className="text-sm font-semibold text-foreground">
                  {message.proposal.kind === 'task' ? 'Draft tugas' : 'Draft agenda'}
                </Text>
                <Badge
                  label={
                    message.proposalStatus === 'pending'
                      ? 'Menunggu'
                      : message.proposalStatus === 'confirmed'
                        ? 'Dikonfirmasi'
                        : 'Ditolak'
                  }
                  tone={
                    message.proposalStatus === 'pending'
                      ? 'brand'
                      : message.proposalStatus === 'confirmed'
                        ? 'positive'
                        : 'danger'
                  }
                />
              </View>
              <Text className="text-base font-semibold text-foreground">
                {message.proposal.title}
              </Text>
              <Text className="text-sm text-muted-foreground">
                {message.proposal.kind === 'task'
                  ? message.proposal.dueDate
                    ? `Tenggat ${formatProposalDate(message.proposal.dueDate)}`
                    : 'Tanpa tenggat'
                  : `${formatProposalDate(message.proposal.date)}${
                      message.proposal.startTime
                        ? ' · ' + message.proposal.startTime
                        : ' · seharian'
                    }`}
              </Text>

              {message.proposalStatus === 'pending' ? (
                <View className="flex-row flex-wrap justify-end gap-2">
                  <Button
                    disabled={isProposalBusy}
                    onPress={() =>
                      void (message.proposal && isPlannerProposal(message.proposal) &&
                      message.proposal.kind === 'task'
                        ? saveTaskProposal(message)
                        : saveEventProposal(message))
                    }
                    size="sm">
                    <Text className="text-primary-foreground">
                      {message.proposal.kind === 'task' ? 'Simpan tugas' : 'Simpan agenda'}
                    </Text>
                  </Button>
                  <Button
                    disabled={isProposalBusy}
                    onPress={() => void rejectProposal(message.id)}
                    size="sm"
                    variant="outline">
                    <Text className="text-foreground">Tolak</Text>
                  </Button>
                </View>
              ) : (
                <Text className="text-xs text-muted-foreground">
                  {message.proposalStatus === 'confirmed'
                    ? 'Usulan pernah disimpan ke Planner.'
                    : 'Usulan ditolak; tidak ada yang disimpan.'}
                </Text>
              )}
            </View>
          ) : (
            <View className="gap-2 rounded-2xl border border-border bg-card p-4">
              <View className="flex-row items-center justify-between gap-2">
                <Text className="text-sm font-semibold text-foreground">
                  Draft {message.proposal.type === 'income' ? 'pemasukan' : 'pengeluaran'}
                </Text>
                <Badge
                  label={
                    message.proposalStatus === 'pending'
                      ? 'Menunggu'
                      : message.proposalStatus === 'confirmed'
                        ? 'Dikonfirmasi'
                        : 'Ditolak'
                  }
                  tone={
                    message.proposalStatus === 'pending'
                      ? 'brand'
                      : message.proposalStatus === 'confirmed'
                        ? 'positive'
                        : 'danger'
                  }
                />
              </View>
              <Text
                className="text-xl font-semibold text-foreground"
                style={{ fontVariant: ['tabular-nums'] }}>
                {formatIDR(message.proposal.amount)}
              </Text>
              <Text className="text-sm text-muted-foreground">
                {message.proposal.description ?? 'Tanpa catatan'} ·{' '}
                {formatProposalDate(message.proposal.occurredDate)}
                {message.proposal.categoryHint ? ` · ${message.proposal.categoryHint}` : ''}
              </Text>

              {message.proposalStatus === 'pending' ? (
                <View className="flex-row flex-wrap justify-end gap-2">
                  <Button
                    disabled={activeWallets.length === 0 || isProposalBusy}
                    onPress={() => openProposal(message)}
                    size="sm">
                    <Text className="text-primary-foreground">Tinjau & konfirmasi</Text>
                  </Button>
                  <Button
                    disabled={isProposalBusy}
                    onPress={() => void rejectProposal(message.id)}
                    size="sm"
                    variant="outline">
                    <Text className="text-foreground">Tolak</Text>
                  </Button>
                </View>
              ) : (
                <Text className="text-xs text-muted-foreground">
                  {message.proposalStatus === 'confirmed'
                    ? 'Usulan ini pernah dikonfirmasi. Periksa transaksi di Keuangan.'
                    : 'Usulan ditolak; transaksi tidak dibuat.'}
                </Text>
              )}
            </View>
          )
        ) : null}
      </View>
    );
  }

  return (
    <>
      <SafeAreaView className="flex-1 bg-background" edges={['top']}>
        <AmbientBackground />
        <View className="flex-1 flex-col">
          <View className="mx-auto w-full max-w-[720px] gap-1 px-5 pb-3 pt-4">
            <View className="flex-row items-center justify-between gap-3">
              <Text
                accessibilityRole="header"
                className="flex-1 text-[22px] font-semibold leading-7 tracking-[-0.02em] text-foreground">
                Asisten AI
              </Text>
              {(
                <Pressable
                  accessibilityLabel="Riwayat percakapan"
                  accessibilityRole="button"
                  className="h-11 w-11 items-center justify-center rounded-full border border-border bg-card active:scale-[0.97] active:opacity-75"
                  disabled={isSending || isDeleting}
                  hitSlop={8}
                  onPress={() => void openHistory()}>
                  <SymbolView
                    name={{ ios: 'clock.arrow.circlepath', android: 'history', web: 'history' }}
                    size={18}
                    tintColor="#0F2F52"
                  />
                </Pressable>
              )}
              <Pressable
                  accessibilityLabel="Mulai percakapan baru"
                  accessibilityRole="button"
                  className="h-11 w-11 items-center justify-center rounded-full border border-border bg-card active:scale-[0.97] active:opacity-75"
                  disabled={isSending || isDeleting || isCreating}
                  hitSlop={8}
                  onPress={() => void startNewConversation()}>
                  <SymbolView
                    name={{ ios: 'square.and.pencil', android: 'edit_square', web: 'edit_square' }}
                    size={18}
                    tintColor="#0F2F52"
                  />
                </Pressable>
              {conversationId && messages.length > 0 ? (
                <Pressable
                  accessibilityLabel="Hapus seluruh riwayat Asisten AI"
                  accessibilityRole="button"
                  className="h-11 w-11 items-center justify-center rounded-full border border-border bg-card active:scale-[0.97] active:opacity-75"
                  disabled={isDeleting || isSending}
                  hitSlop={8}
                  onPress={confirmRemoveHistory}>
                  <SymbolView
                    name={{ ios: 'trash', android: 'delete', web: 'delete' }}
                    size={18}
                    tintColor={isDeleting ? '#E2E5E9' : '#0F2F52'}
                  />
                </Pressable>
              ) : null}
            </View>
            <Pressable
              accessibilityLabel="Info pengiriman data ke AI"
              accessibilityRole="button"
              className="flex-row items-center gap-1.5 self-start py-1 pr-2 active:scale-[0.97] active:opacity-75"
              onPress={() => setShowDisclosure((current) => !current)}>
              <SymbolView
                name={{ ios: 'lock.shield', android: 'privacy_tip', web: 'privacy_tip' }}
                size={14}
                tintColor="#636E7B"
              />
              <Text className="text-[12px] font-medium text-muted-foreground">
                Info pengiriman data
              </Text>
              <SymbolView
                name={
                  showDisclosure
                    ? { ios: 'chevron.up', android: 'expand_less', web: 'expand_less' }
                    : { ios: 'chevron.down', android: 'expand_more', web: 'expand_more' }
                }
                size={14}
                tintColor="#636E7B"
              />
            </Pressable>
            {showDisclosure ? (
              <Text className="text-[12px] leading-5 text-muted-foreground">
                Pesan diproses lewat layanan AI (OpenRouter) dan disimpan di riwayat akunmu. Untuk
                pertanyaan keuangan, ringkasan bulan ini, kategori, tren 6 bulan, dan 40 transaksi
                terakhir ikut dikirim. Data yang dikirim mengikuti kebijakan penyedia model yang
                dipilih pengelola aplikasi. Maksimal 10 pesan per hari, reset 00.00 WIB; pesan
                terkirim tetap memakai kuota meski layanan AI gagal.
              </Text>
            ) : null}
          </View>
          <View className="flex-1 overflow-hidden">
            {isLoading ? (
              <View className="flex-1 items-center justify-center gap-3">
                <ActivityIndicator color="#0F2F52" />
                <Text className="text-sm text-muted-foreground">
                  Memuat riwayat Asisten AI...
                </Text>
              </View>
            ) : messages.length === 0 ? (
              <View className="flex-1 items-center justify-center px-5">
                <View
                  className="w-full max-w-[440px] items-center gap-4 rounded-3xl border border-border bg-card px-5 py-6"
                  style={{
                    elevation: 2,
                    shadowColor: '#1F2933',
                    shadowOffset: { width: 0, height: 4 },
                    shadowOpacity: 0.06,
                    shadowRadius: 12,
                  }}>
                  <View className="h-14 w-14 items-center justify-center rounded-full bg-accent">
                    <SymbolView
                      name={{ ios: 'sparkles', android: 'auto_awesome', web: 'auto_awesome' }}
                      size={26}
                      tintColor="#0F2F52"
                    />
                  </View>
                  <Text className="text-[16px] font-semibold text-foreground">
                    Belum ada percakapan
                  </Text>
                  <Text className="text-center text-[13px] leading-5 text-muted-foreground">
                    Tanya ringkasan keuangan, minta catat transaksi, atau usul tugas dan agenda.
                  </Text>
                  <View className="w-full gap-2 pt-1">
                    {SUGGESTIONS.map((suggestion) => (
                      <Pressable
                        accessibilityRole="button"
                        className="flex-row items-center justify-between gap-3 rounded-2xl border border-border bg-card px-4 py-3 active:scale-[0.97] active:opacity-75"
                        key={suggestion}
                        onPress={() => setPrompt(suggestion)}>
                        <Text className="flex-1 text-[13px] font-medium text-foreground">
                          {suggestion}
                        </Text>
                        <SymbolView
                          name={{ ios: 'arrow.up.right', android: 'north_east', web: 'north_east' }}
                          size={14}
                          tintColor="#0F2F52"
                        />
                      </Pressable>
                    ))}
                  </View>
                </View>
              </View>
            ) : (
              <ScrollView
                ref={scrollViewRef}
                className="flex-1 px-5 py-4"
                contentContainerStyle={{ minHeight: '100%', paddingBottom: 20 }}
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled">
                {notice && <Notice message={notice} className="mb-3" />}
                {error && <Notice message={error} tone="error" className="mb-3" />}
                <View accessibilityLiveRegion="polite" className="mx-auto w-full max-w-[720px] gap-5">
                  {messages.map(renderMessage)}
                  {isSending ? (
                    <View className="flex-row items-start gap-2.5">
                      <View className="mt-1 h-8 w-8 items-center justify-center rounded-full border border-border bg-card">
                        <SymbolView
                          name={{ ios: 'sparkles', android: 'auto_awesome', web: 'auto_awesome' }}
                          size={16}
                          tintColor="#0F2F52"
                        />
                      </View>
                      <View className="flex-row items-center gap-2 rounded-2xl rounded-tl-md border border-border bg-card px-4 py-3">
                        <Text className="text-[13px] text-muted-foreground">
                          AI sedang mengetik •••
                        </Text>
                      </View>
                    </View>
                  ) : null}
                </View>
              </ScrollView>
            )}
          </View>

          <KeyboardAvoidingView
            behavior="padding"
            keyboardVerticalOffset={0}>
            <View
              className="mx-auto w-full max-w-[720px] px-4 pt-2"
              style={{ paddingBottom: insets.bottom + 12 }}>
              <View
                className={`flex-row items-end gap-2 rounded-3xl border bg-card px-2.5 py-2 ${
                  composerFocused ? 'border-primary' : 'border-border'
                }`}
                style={{
                  elevation: 3,
                  shadowColor: '#1F2933',
                  shadowOffset: { width: 0, height: 4 },
                  shadowOpacity: 0.08,
                  shadowRadius: 12,
                }}>
              <TextInput
                accessibilityLabel="Tulis pesan untuk Asisten AI"
                className="max-h-36 min-h-11 flex-1 px-2 py-2.5 text-[15px] text-foreground"
                editable={!isLoading && !isDeleting && Boolean(financeOptions)}
                maxLength={1000}
                multiline
                onBlur={() => setComposerFocused(false)}
                onChangeText={setPrompt}
                onFocus={() => setComposerFocused(true)}
                submitBehavior="newline"
                placeholder="Ketik pesan..."
                placeholderTextColor="#9AA4AE"
                value={prompt}
              />
              <Pressable
                accessibilityLabel="Kirim pesan ke Asisten AI"
                accessibilityRole="button"
                accessibilityState={{
                  disabled: !prompt.trim() || isLoading || isSending || isDeleting || !financeOptions,
                }}
                className={`h-11 w-11 items-center justify-center rounded-full ${
                  !prompt.trim() || isLoading || isSending || isDeleting || !financeOptions
                    ? 'bg-secondary'
                    : 'bg-primary'
                }`}
                disabled={
                  !prompt.trim() || isLoading || isSending || isDeleting || !financeOptions
                }
                onPress={() => void submitMessage()}>
                <SymbolView
                  name={{ ios: 'arrow.up', android: 'arrow_upward', web: 'arrow_upward' }}
                  size={20}
                  tintColor={
                    !prompt.trim() || isLoading || isSending || isDeleting || !financeOptions
                      ? '#636E7B'
                      : '#ffffff'
                  }
                />
              </Pressable>
              </View>
            </View>
          </KeyboardAvoidingView>
        </View>
      </SafeAreaView>

      {editingProposal && financeOptions ? (
        <TransactionForm
          categories={financeOptions.categories}
          defaultWalletId={defaultWalletId}
          initialDraft={editingProposal.draft}
          initialType={editingProposal.draft.type}
          key={editingProposal.message.id}
          onClose={() => setEditingProposal(null)}
          onSave={(draft) => saveProposal(draft, editingProposal.message.id)}
          wallets={financeOptions.wallets}
        />
      ) : null}

      <Modal
        animationType="fade"
        onRequestClose={() => setHistoryOpen(false)}
        transparent
        visible={historyOpen}>
        <Pressable
          accessibilityLabel="Tutup riwayat percakapan"
          className="flex-1 justify-end"
          style={{ backgroundColor: 'rgba(10,15,26,0.4)' }}
          onPress={() => setHistoryOpen(false)}>
          <Pressable
            className="max-h-[70%] gap-3 rounded-t-3xl border border-border bg-card px-5 pb-6 pt-5"
            onPress={() => undefined}>
            <View className="flex-row items-center justify-between gap-3">
              <Text className="text-[17px] font-semibold text-foreground">Riwayat percakapan</Text>
              <Pressable
                accessibilityLabel="Tutup"
                accessibilityRole="button"
                className="h-9 w-9 items-center justify-center rounded-full active:bg-secondary"
                hitSlop={8}
                onPress={() => setHistoryOpen(false)}>
                <SymbolView
                  name={{ ios: 'xmark', android: 'close', web: 'close' }}
                  size={18}
                  tintColor="#1F2933"
                />
              </Pressable>
            </View>
            {isHistoryLoading ? (
              <View className="gap-3 py-2">
                <Skeleton height={16} width="70%" />
                <Skeleton height={16} width="55%" />
                <Skeleton height={16} width="62%" />
              </View>
            ) : conversations.length === 0 ? (
              <Text className="py-4 text-[13px] text-muted-foreground">
                Belum ada percakapan tersimpan.
              </Text>
            ) : (
              <ScrollView className="flex-shrink" showsVerticalScrollIndicator={false}>
                {conversations.map((conversation) => {
                  const isActive = conversation.id === conversationId;
                  return (
                    <View
                      className={`flex-row items-center gap-2 rounded-2xl px-3 py-1 ${
                        isActive ? 'bg-accent' : ''
                      }`}
                      key={conversation.id}>
                      <Pressable
                        accessibilityLabel={`Buka percakapan ${conversation.title}`}
                        accessibilityRole="button"
                        accessibilityState={{ selected: isActive }}
                        className="min-h-11 min-w-0 flex-1 flex-row items-center gap-3 py-2 active:opacity-75"
                        onPress={() => selectConversation(conversation)}>
                        <SymbolView
                          name={{ ios: 'bubble.left', android: 'chat_bubble', web: 'chat_bubble' }}
                          size={18}
                          tintColor={isActive ? '#0F2F52' : '#636E7B'}
                        />
                        <View className="min-w-0 flex-1 gap-0.5">
                          <Text
                            className={`text-[14px] ${isActive ? 'font-semibold text-primary' : 'font-medium text-foreground'}`}
                            numberOfLines={1}>
                            {conversation.title}
                          </Text>
                          <Text className="text-[12px] text-muted-foreground">
                            {formatConversationTime(conversation.updatedAt)}
                          </Text>
                        </View>
                      </Pressable>
                      <Pressable
                        accessibilityHint="Menghapus percakapan ini secara permanen"
                        accessibilityLabel={`Hapus percakapan ${conversation.title}`}
                        accessibilityRole="button"
                        className="h-11 w-11 items-center justify-center rounded-full active:bg-secondary"
                        hitSlop={4}
                        onPress={() => confirmRemoveConversation(conversation)}>
                        <SymbolView
                          name={{ ios: 'trash', android: 'delete', web: 'delete' }}
                          size={18}
                          tintColor="#8E2434"
                        />
                      </Pressable>
                    </View>
                  );
                })}
              </ScrollView>
            )}
          </Pressable>
        </Pressable>
      </Modal>

    </>
  );
}