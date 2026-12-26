export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Database = {
  public: {
    Tables: {
      app_wallets: {
        Row: {
          id: string;
          user_id: string;
          name: string;
          currency: string;
          opening_balance: number;
          is_archived: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id?: string;
          name?: string;
          currency?: string;
          opening_balance?: number;
          is_archived?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          name?: string;
          currency?: string;
          opening_balance?: number;
          is_archived?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      app_categories: {
        Row: {
          id: string;
          user_id: string;
          type: 'income' | 'expense';
          name: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          type: 'income' | 'expense';
          name: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          type?: 'income' | 'expense';
          name?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      app_transactions: {
        Row: {
          id: string;
          user_id: string;
          wallet_id: string;
          category_id: string | null;
          type: 'income' | 'expense';
          amount: number;
          description: string | null;
          occurred_at: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id?: string;
          wallet_id: string;
          category_id?: string | null;
          type: 'income' | 'expense';
          amount: number;
          description?: string | null;
          occurred_at?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          wallet_id?: string;
          category_id?: string | null;
          type?: 'income' | 'expense';
          amount?: number;
          description?: string | null;
          occurred_at?: string;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'app_transactions_category_owner_type_fk';
            columns: ['user_id', 'category_id', 'type'];
            isOneToOne: false;
            referencedRelation: 'app_categories';
            referencedColumns: ['user_id', 'id', 'type'];
          },
          {
            foreignKeyName: 'app_transactions_wallet_owner_fk';
            columns: ['user_id', 'wallet_id'];
            isOneToOne: false;
            referencedRelation: 'app_wallets';
            referencedColumns: ['user_id', 'id'];
          },
        ];
      };
      app_wallet_transfers: {
        Row: {
          id: string;
          user_id: string;
          from_wallet_id: string;
          to_wallet_id: string;
          amount: number;
          description: string | null;
          occurred_at: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id?: string;
          from_wallet_id: string;
          to_wallet_id: string;
          amount: number;
          description?: string | null;
          occurred_at?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          from_wallet_id?: string;
          to_wallet_id?: string;
          amount?: number;
          description?: string | null;
          occurred_at?: string;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'app_wallet_transfers_from_owner_fk';
            columns: ['user_id', 'from_wallet_id'];
            isOneToOne: false;
            referencedRelation: 'app_wallets';
            referencedColumns: ['user_id', 'id'];
          },
          {
            foreignKeyName: 'app_wallet_transfers_to_owner_fk';
            columns: ['user_id', 'to_wallet_id'];
            isOneToOne: false;
            referencedRelation: 'app_wallets';
            referencedColumns: ['user_id', 'id'];
          },
        ];
      };
      app_prayer_settings: {
        Row: {
          user_id: string;
          latitude: number;
          longitude: number;
          calculation_method: 'indonesia' | 'mwl' | 'egyptian' | 'umm_al_qura';
          madhab: 'shafi' | 'hanafi';
          fajr_adjust: number;
          dhuhr_adjust: number;
          asr_adjust: number;
          maghrib_adjust: number;
          isha_adjust: number;
          time_zone: string | null;
          updated_at: string;
        };
        Insert: {
          user_id?: string;
          latitude: number;
          longitude: number;
          calculation_method?: 'indonesia' | 'mwl' | 'egyptian' | 'umm_al_qura';
          madhab?: 'shafi' | 'hanafi';
          fajr_adjust?: number;
          dhuhr_adjust?: number;
          asr_adjust?: number;
          maghrib_adjust?: number;
          isha_adjust?: number;
          time_zone?: string | null;
          updated_at?: string;
        };
        Update: {
          user_id?: string;
          latitude?: number;
          longitude?: number;
          calculation_method?: 'indonesia' | 'mwl' | 'egyptian' | 'umm_al_qura';
          madhab?: 'shafi' | 'hanafi';
          fajr_adjust?: number;
          dhuhr_adjust?: number;
          asr_adjust?: number;
          maghrib_adjust?: number;
          isha_adjust?: number;
          time_zone?: string | null;
          updated_at?: string;
        };
        Relationships: [];
      };
      app_budgets: {
        Row: {
          id: string;
          user_id: string;
          category_id: string | null;
          category_type: 'expense';
          category_key: string;
          amount: number;
          period_start: string;
          period_end: string;
          carry_over: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id?: string;
          category_id?: string | null;
          category_type?: 'expense';
          category_key?: never;
          amount: number;
          period_start: string;
          period_end: string;
          carry_over?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          category_id?: string | null;
          category_type?: 'expense';
          category_key?: never;
          amount?: number;
          period_start?: string;
          period_end?: string;
          carry_over?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'app_budgets_category_owner_type_fk';
            columns: ['user_id', 'category_id', 'category_type'];
            isOneToOne: false;
            referencedRelation: 'app_categories';
            referencedColumns: ['user_id', 'id', 'type'];
          },
        ];
      };
      app_habits: {
        Row: {
          id: string;
          user_id: string;
          name: string;
          is_archived: boolean;
          frequency: 'daily' | 'weekly';
          target_per_period: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id?: string;
          name: string;
          is_archived?: boolean;
          frequency?: 'daily' | 'weekly';
          target_per_period?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          name?: string;
          is_archived?: boolean;
          frequency?: 'daily' | 'weekly';
          target_per_period?: number;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      app_habit_logs: {
        Row: {
          id: string;
          user_id: string;
          habit_id: string;
          log_date: string;
          count: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id?: string;
          habit_id: string;
          log_date: string;
          count?: number;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          habit_id?: string;
          log_date?: string;
          count?: number;
          created_at?: string;
        };
        Relationships: [];
      };
      app_notes: {
        Row: {
          id: string;
          user_id: string;
          title: string | null;
          body: string;
          note_date: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id?: string;
          title?: string | null;
          body: string;
          note_date: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          title?: string | null;
          body?: string;
          note_date?: string;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      app_events: {
        Row: {
          id: string;
          user_id: string;
          title: string;
          note: string | null;
          event_date: string;
          start_time: string | null;
          end_time: string | null;
          recurrence: 'none' | 'weekly' | 'monthly' | 'yearly';
          recurrence_until: string | null;
          reminder_minutes_before: number | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id?: string;
          title: string;
          note?: string | null;
          event_date: string;
          start_time?: string | null;
          end_time?: string | null;
          recurrence?: 'none' | 'weekly' | 'monthly' | 'yearly';
          recurrence_until?: string | null;
          reminder_minutes_before?: number | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          title?: string;
          note?: string | null;
          event_date?: string;
          start_time?: string | null;
          end_time?: string | null;
          recurrence?: 'none' | 'weekly' | 'monthly' | 'yearly';
          recurrence_until?: string | null;
          reminder_minutes_before?: number | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      app_debts: {
        Row: {
          id: string;
          user_id: string;
          direction: 'payable' | 'receivable';
          counterparty: string;
          amount: number;
          due_date: string | null;
          note: string | null;
          is_settled: boolean;
          settled_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id?: string;
          direction: 'payable' | 'receivable';
          counterparty: string;
          amount: number;
          due_date?: string | null;
          note?: string | null;
          is_settled?: boolean;
          settled_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          direction?: 'payable' | 'receivable';
          counterparty?: string;
          amount?: number;
          due_date?: string | null;
          note?: string | null;
          is_settled?: boolean;
          settled_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      app_savings_goals: {
        Row: {
          id: string;
          user_id: string;
          title: string;
          target_amount: number;
          current_amount: number;
          target_date: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id?: string;
          title: string;
          target_amount: number;
          current_amount?: number;
          target_date?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          title?: string;
          target_amount?: number;
          current_amount?: number;
          target_date?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      app_recurring_transactions: {
        Row: {
          id: string;
          user_id: string;
          wallet_id: string;
          category_id: string | null;
          type: 'income' | 'expense';
          amount: number;
          description: string | null;
          frequency: 'weekly' | 'monthly' | 'yearly';
          start_date: string;
          end_date: string | null;
          period_index: number;
          next_occurrence: string | null;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id?: string;
          wallet_id: string;
          category_id?: string | null;
          type: 'income' | 'expense';
          amount: number;
          description?: string | null;
          frequency: 'weekly' | 'monthly' | 'yearly';
          start_date: string;
          end_date?: string | null;
          period_index?: number;
          next_occurrence?: string | null;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          wallet_id?: string;
          category_id?: string | null;
          type?: 'income' | 'expense';
          amount?: number;
          description?: string | null;
          frequency?: 'weekly' | 'monthly' | 'yearly';
          start_date?: string;
          end_date?: string | null;
          period_index?: number;
          next_occurrence?: string | null;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'app_recurring_transactions_wallet_owner_fk';
            columns: ['user_id', 'wallet_id'];
            isOneToOne: false;
            referencedRelation: 'app_wallets';
            referencedColumns: ['user_id', 'id'];
          },
          {
            foreignKeyName: 'app_recurring_transactions_category_owner_type_fk';
            columns: ['user_id', 'category_id', 'type'];
            isOneToOne: false;
            referencedRelation: 'app_categories';
            referencedColumns: ['user_id', 'id', 'type'];
          },
        ];
      };
      app_recurring_occurrences: {
        Row: {
          id: string;
          user_id: string;
          recurring_transaction_id: string;
          occurrence_date: string;
          status: 'created' | 'skipped';
          transaction_id: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id?: string;
          recurring_transaction_id: string;
          occurrence_date: string;
          status: 'created' | 'skipped';
          transaction_id?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          recurring_transaction_id?: string;
          occurrence_date?: string;
          status?: 'created' | 'skipped';
          transaction_id?: string | null;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'app_recurring_occurrences_schedule_owner_fk';
            columns: ['user_id', 'recurring_transaction_id'];
            isOneToOne: false;
            referencedRelation: 'app_recurring_transactions';
            referencedColumns: ['user_id', 'id'];
          },
          {
            foreignKeyName: 'app_recurring_occurrences_transaction_id_fkey';
            columns: ['transaction_id'];
            isOneToOne: false;
            referencedRelation: 'app_transactions';
            referencedColumns: ['id'];
          },
        ];
      };
      app_ai_conversations: {
        Row: {
          id: string;
          user_id: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      app_ai_messages: {
        Row: {
          id: string;
          user_id: string;
          conversation_id: string;
          request_id: string;
          role: 'user' | 'assistant';
          content: string;
          proposal: Json | null;
          proposal_status: 'not_applicable' | 'pending' | 'confirmed' | 'declined';
          transaction_id: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id?: string;
          conversation_id: string;
          request_id: string;
          role: 'user' | 'assistant';
          content: string;
          proposal?: Json | null;
          proposal_status: 'not_applicable' | 'pending' | 'confirmed' | 'declined';
          transaction_id?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          conversation_id?: string;
          request_id?: string;
          role?: 'user' | 'assistant';
          content?: string;
          proposal?: Json | null;
          proposal_status?: 'not_applicable' | 'pending' | 'confirmed' | 'declined';
          transaction_id?: string | null;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'app_ai_messages_conversation_owner_fk';
            columns: ['user_id', 'conversation_id'];
            isOneToOne: false;
            referencedRelation: 'app_ai_conversations';
            referencedColumns: ['user_id', 'id'];
          },
          {
            foreignKeyName: 'app_ai_messages_transaction_id_fkey';
            columns: ['transaction_id'];
            isOneToOne: false;
            referencedRelation: 'app_transactions';
            referencedColumns: ['id'];
          },
        ];
      };
      app_ai_daily_usage: {
        Row: {
          user_id: string;
          usage_date: string;
          request_count: number;
        };
        Insert: {
          user_id: string;
          usage_date: string;
          request_count: number;
        };
        Update: {
          user_id?: string;
          usage_date?: string;
          request_count?: number;
        };
        Relationships: [];
      };
      app_tasks: {
        Row: {
          id: string;
          user_id: string;
          title: string;
          description: string | null;
          status: 'todo' | 'in_progress' | 'done';
          priority: 'low' | 'medium' | 'high';
          due_date: string | null;
          reminder_at: string | null;
          reminder_time: string | null;
          reminder_timezone: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id?: string;
          title: string;
          description?: string | null;
          status?: 'todo' | 'in_progress' | 'done';
          priority?: 'low' | 'medium' | 'high';
          due_date?: string | null;
          reminder_at?: string | null;
          reminder_time?: string | null;
          reminder_timezone?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          title?: string;
          description?: string | null;
          status?: 'todo' | 'in_progress' | 'done';
          priority?: 'low' | 'medium' | 'high';
          due_date?: string | null;
          reminder_at?: string | null;
          reminder_time?: string | null;
          reminder_timezone?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      app_push_tokens: {
        Row: {
          id: string;
          user_id: string;
          expo_push_token: string;
          platform: 'ios' | 'android';
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id?: string;
          expo_push_token: string;
          platform: 'ios' | 'android';
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          expo_push_token?: string;
          platform?: 'ios' | 'android';
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: {
      create_wallet_transfer: {
        Args: {
          p_transfer_id: string;
          p_from_wallet_id: string;
          p_to_wallet_id: string;
          p_amount: number;
          p_description: string | null;
          p_occurred_at: string;
        };
        Returns: string;
      };
      set_wallet_archived: {
        Args: {
          p_wallet_id: string;
          p_is_archived: boolean;
        };
        Returns: boolean;
      };
      delete_empty_wallet: {
        Args: {
          p_wallet_id: string;
        };
        Returns: boolean;
      };
      resolve_recurring_occurrence: {
        Args: {
          p_schedule_id: string;
          p_occurrence_date: string;
          p_action: 'create' | 'skip';
          p_occurred_at?: string | null;
        };
        Returns: {
          occurrence_status: string;
          transaction_id: string | null;
          next_occurrence: string | null;
          schedule_active: boolean;
        }[];
      };
      consume_ai_daily_request: {
        Args: {
          p_user_id: string;
        };
        Returns: number;
      };
      get_ai_usage_today: {
        Args: Record<PropertyKey, never>;
        Returns: number;
      };
      confirm_ai_planner_proposal: {
        Args: {
          p_message_id: string;
        };
        Returns: boolean;
      };
      save_ai_exchange: {
        Args: {
          p_user_id: string;
          p_conversation_id: string;
          p_request_id: string;
          p_user_content: string;
          p_assistant_content: string;
          p_proposal: Json | null;
        };
        Returns: {
          user_message_id: string;
          assistant_message_id: string;
          created_at: string;
          proposal_status: string;
        }[];
      };
      confirm_ai_transaction_proposal: {
        Args: {
          p_message_id: string;
          p_wallet_id: string;
          p_type: 'income' | 'expense';
          p_amount: number;
          p_category_id: string | null;
          p_description: string | null;
          p_occurred_at: string;
        };
        Returns: string;
      };
      decline_ai_transaction_proposal: {
        Args: {
          p_message_id: string;
        };
        Returns: boolean;
      };
      claim_due_task_reminders: {
        Args: {
          p_limit: number;
        };
        Returns: {
          task_id: string;
          user_id: string;
          reminder_at: string;
        }[];
      };
      advance_task_reminder: {
        Args: {
          p_task_id: string;
          p_expected_at: string;
        };
        Returns: boolean;
      };
      release_task_reminder: {
        Args: {
          p_task_id: string;
        };
        Returns: boolean;
      };
      register_app_push_token: {
        Args: {
          p_expo_push_token: string;
          p_platform: 'ios' | 'android';
        };
        Returns: string;
      };
      unregister_app_push_token: {
        Args: {
          p_expo_push_token: string;
        };
        Returns: boolean;
      };
    };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};
