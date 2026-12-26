import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import type { ScrollViewInstance } from 'react-native';
import { TransactionForm } from '@/components/finance/transaction-form';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Notice } from '@/components/ui/notice';
import {
  confirmAssistantEventProposal,
  confirmAssistantTaskProposal,
  confirmAssistantTransaction,
  declineAssistantProposal,
  deleteAssistantConversation,
  getProposalCategoryId,
  loadAssistantMessages,
  loadOrCreateAssistantConversation,
  sendAssistantMessage,
  toAssistantDraft,
} from '@/features/assistant/assistant-service';
import { isPlannerProposal } from '@/features/assistant/types';
import type { AssistantMessage } from '@/features/assistant/types';
import { formatIDR } from '@/features/finance/format';
import { loadFinanceOptions } from '@/features/finance/finance-service';
import type { FinanceOptions } from '@/features/finance/finance-service';
import type { TransactionDraft } from '@/features/finance/types';

function getErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : 'Asisten AI gagal memproses permintaan.';
}

function formatProposalDate(dateKey: string) {
  const [year, month, day] = dateKey.split('-');
  return `${day}/${month}/${year}`;
}

export default function AssistantScreen() {
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [messages, setMessages] = useState<AssistantMessage[]>([]);
  const [financeOptions, setFinanceOptions] = useState<FinanceOptions | null>(null);
  const [prompt, setPrompt] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isSending, setIsSending] = useState(false);
  const [busyProposalId, setBusyProposalId] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [editingProposal, setEditingProposal] = useState<{
    message: AssistantMessage;
    draft: TransactionDraft;
  } | null>(null);
  const scrollViewRef = useRef<ScrollViewInstance | null>(null);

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
  }, [messages]);

  async function submitMessage() {
    const text = prompt.trim();
    if (!text || text.length > 1000 || isSending || !financeOptions) {
      return;
    }

    setIsSending(true);
    setError(null);
    setNotice(null);
    try {
      const id = conversationId ?? (await loadOrCreateAssistantConversation());
      setConversationId(id);
      const exchange = await sendAssistantMessage(id, text);
      setMessages((current) => [...current, exchange.userMessage, exchange.assistantMessage]);
      setPrompt('');
    } catch (sendError) {
      setError(getErrorMessage(sendError));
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
      setConversationId(null);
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
        className={`max-w-[88%] gap-2 px-4 py-3 ${
          isUser
            ? 'self-end rounded-2xl rounded-br-md bg-primary'
            : 'self-start rounded-2xl rounded-bl-md border border-border bg-card'
        }`}
        key={message.id}>
        <Text
          className={`text-[11px] font-medium ${
            isUser ? 'text-primary-foreground/70' : 'text-muted-foreground'
          }`}>
          {isUser ? 'Kamu' : 'Asisten AI'}
        </Text>
        <Text
          className={`text-sm leading-6 ${
            isUser ? 'text-primary-foreground' : 'text-foreground'
          }`}>
          {message.content}
        </Text>

        {message.proposal ? (
          isPlannerProposal(message.proposal) ? (
            <View className="gap-2 rounded-xl border border-border bg-background/60 p-3">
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
                  tone={message.proposalStatus === 'pending' ? 'subtle' : 'outline'}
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
            <View className="gap-2 rounded-xl border border-border bg-background/60 p-3">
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
                  tone={message.proposalStatus === 'pending' ? 'subtle' : 'outline'}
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
        <View className="flex-1 flex-col">
          <View className="gap-3 px-5 pb-3 pt-6">
            <View className="flex-row items-center justify-between gap-3">
              <Text
                accessibilityRole="header"
                className="flex-1 text-[26px] font-semibold leading-8 tracking-[-0.02em] text-foreground">
                Asisten AI
              </Text>
              {conversationId && messages.length > 0 ? (
                <Button
                  accessibilityLabel="Hapus seluruh riwayat Asisten AI"
                  disabled={isDeleting || isSending}
                  onPress={confirmRemoveHistory}
                  size="sm"
                  variant="ghost">
                  <Text className="text-muted-foreground">
                    {isDeleting ? 'Menghapus...' : 'Hapus riwayat'}
                  </Text>
                </Button>
              ) : null}
            </View>
            <Text className="text-[13px] leading-5 text-muted-foreground">
              Pesan dikirim ke Gemini dan disimpan di riwayat akunmu. Untuk menjawab pertanyaan
              keuangan, ringkasan bulan ini, kategori, tren 6 bulan, dan 40 transaksi terakhir ikut
              dikirim ke Gemini. Pada Free Tier, Google dapat memakai prompt dan jawaban untuk
              meningkatkan produk. Maksimal 10 pesan per hari, reset 00.00 WIB; pesan terkirim
              tetap memakai kuota meski Gemini gagal.
            </Text>
          </View>
          <View className="flex-1 overflow-hidden">
            {isLoading ? (
              <View className="flex-1 items-center justify-center gap-3">
                <ActivityIndicator />
                <Text className="text-sm text-muted-foreground">
                  Memuat riwayat Asisten AI...
                </Text>
              </View>
            ) : messages.length === 0 ? (
              <View className="flex-1 items-center justify-center px-6">
                <Card className="p-6 w-full">
                  <Text className="text-base font-semibold text-foreground text-center">
                    Belum ada percakapan
                  </Text>
                  <Text className="mt-2 text-sm leading-5 text-muted-foreground text-center">
                    Contoh: &quot;Catat beli nasi 25rb&quot; atau &quot;Cuaca hari ini?&quot; Asisten bisa bikin draft
                    transaksi atau jawab pertanyaan umum.
                  </Text>
                </Card>
              </View>
            ) : (
              <ScrollView
                ref={scrollViewRef}
                className="flex-1 px-4 py-4"
                contentContainerStyle={{ minHeight: '100%', paddingBottom: 20 }}
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled">
                {notice && <Notice message={notice} className="mb-3" />}
                {error && <Notice message={error} tone="error" className="mb-3" />}
                <View accessibilityLiveRegion="polite" className="gap-3">
                  {messages.map(renderMessage)}
                </View>
              </ScrollView>
            )}
          </View>

          <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            keyboardVerticalOffset={0}
            className="border-t border-border bg-background">
            <View className="gap-3 p-4">
              <TextInput
                accessibilityLabel="Tulis pesan untuk Asisten AI"
                className="min-h-[56px] max-h-40 rounded-2xl border border-border bg-card px-4 py-3 text-base text-foreground"
                editable={!isLoading && !isSending && !isDeleting && Boolean(financeOptions)}
                maxLength={1000}
                multiline
                onChangeText={setPrompt}
                onSubmitEditing={() => void submitMessage()}
                placeholder='Ketik pesan... (contoh: Catat beli nasi 25rb)'
                placeholderTextColor="#8a8a8a"
                textAlignVertical="top"
                value={prompt}
              />
              <View className="flex-row items-center justify-between gap-3">
                <Text className="text-xs text-muted-foreground">{prompt.length}/1000</Text>
                <Button
                  accessibilityLabel="Kirim pesan ke Asisten AI"
                  disabled={
                    !prompt.trim() || isLoading || isSending || isDeleting || !financeOptions
                  }
                  onPress={() => void submitMessage()}>
                  {isSending ? (
                    <ActivityIndicator color="#ffffff" />
                  ) : (
                    <Text className="text-primary-foreground">Kirim</Text>
                  )}
                </Button>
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
    </>
  );
}