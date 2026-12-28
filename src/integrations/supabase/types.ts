export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "13.0.5"
  }
  public: {
    Tables: {
      account_links: {
        Row: {
          created_at: string
          id: string
          last_synced_at: string | null
          linked_user_id: string
          owner_user_id: string
          status: string
          sync_fields: string[]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          last_synced_at?: string | null
          linked_user_id: string
          owner_user_id: string
          status?: string
          sync_fields?: string[]
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          last_synced_at?: string | null
          linked_user_id?: string
          owner_user_id?: string
          status?: string
          sync_fields?: string[]
          updated_at?: string
        }
        Relationships: []
      }
      admin_audit_log: {
        Row: {
          action: string
          actor_id: string | null
          actor_role: string | null
          created_at: string
          details: Json | null
          id: string
          target_id: string | null
          target_table: string
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_id?: string | null
          actor_role?: string | null
          created_at?: string
          details?: Json | null
          id?: string
          target_id?: string | null
          target_table: string
        }
        Update: {
          action?: string
          actor_id?: string | null
          actor_role?: string | null
          created_at?: string
          details?: Json | null
          id?: string
          target_id?: string | null
          target_table?: string
        }
        Relationships: []
      }
      advertisements: {
        Row: {
          clicks_count: number
          created_at: string
          created_by: string | null
          description: string | null
          ends_at: string | null
          id: string
          image_url: string | null
          is_active: boolean
          link_url: string | null
          placement: string
          starts_at: string
          title: string
          updated_at: string
          views_count: number
        }
        ComputedFields: never
        Insert: {
          clicks_count?: number
          created_at?: string
          created_by?: string | null
          description?: string | null
          ends_at?: string | null
          id?: string
          image_url?: string | null
          is_active?: boolean
          link_url?: string | null
          placement?: string
          starts_at?: string
          title: string
          updated_at?: string
          views_count?: number
        }
        Update: {
          clicks_count?: number
          created_at?: string
          created_by?: string | null
          description?: string | null
          ends_at?: string | null
          id?: string
          image_url?: string | null
          is_active?: boolean
          link_url?: string | null
          placement?: string
          starts_at?: string
          title?: string
          updated_at?: string
          views_count?: number
        }
        Relationships: []
      }
      agent_organization_memberships: {
        Row: {
          agent_id: string
          created_at: string
          id: string
          joined_at: string | null
          organization_id: string
          role: string | null
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          agent_id: string
          created_at?: string
          id?: string
          joined_at?: string | null
          organization_id: string
          role?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          agent_id?: string
          created_at?: string
          id?: string
          joined_at?: string | null
          organization_id?: string
          role?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "agent_organization_memberships_agent_id_fkey"
            columns: ["agent_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "agent_organization_memberships_agent_id_fkey"
            columns: ["agent_id"]
            isOneToOne: false
            referencedRelation: "profiles_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "agent_organization_memberships_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organization_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      agent_profiles: {
        Row: {
          agency_name: string
          avatar_url: string | null
          bio: string | null
          category: string | null
          clients_represented: number | null
          commission_rate: number | null
          created_at: string
          deals_completed: number | null
          email: string | null
          id: string
          license_number: string | null
          location: string | null
          phone: string | null
          services: string[] | null
          specialization: string[] | null
          updated_at: string
          user_id: string
          verified: boolean | null
          website: string | null
        }
        ComputedFields: never
        Insert: {
          agency_name: string
          avatar_url?: string | null
          bio?: string | null
          category?: string | null
          clients_represented?: number | null
          commission_rate?: number | null
          created_at?: string
          deals_completed?: number | null
          email?: string | null
          id?: string
          license_number?: string | null
          location?: string | null
          phone?: string | null
          services?: string[] | null
          specialization?: string[] | null
          updated_at?: string
          user_id: string
          verified?: boolean | null
          website?: string | null
        }
        Update: {
          agency_name?: string
          avatar_url?: string | null
          bio?: string | null
          category?: string | null
          clients_represented?: number | null
          commission_rate?: number | null
          created_at?: string
          deals_completed?: number | null
          email?: string | null
          id?: string
          license_number?: string | null
          location?: string | null
          phone?: string | null
          services?: string[] | null
          specialization?: string[] | null
          updated_at?: string
          user_id?: string
          verified?: boolean | null
          website?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "agent_profiles_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "agent_profiles_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles_public"
            referencedColumns: ["id"]
          },
        ]
      }
      agent_suggestions: {
        Row: {
          acted_on: boolean
          action_data: Json | null
          action_link: string | null
          created_at: string
          description: string | null
          dismissed: boolean
          expires_at: string | null
          id: string
          suggestion_type: string
          title: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          acted_on?: boolean
          action_data?: Json | null
          action_link?: string | null
          created_at?: string
          description?: string | null
          dismissed?: boolean
          expires_at?: string | null
          id?: string
          suggestion_type?: string
          title: string
          user_id: string
        }
        Update: {
          acted_on?: boolean
          action_data?: Json | null
          action_link?: string | null
          created_at?: string
          description?: string | null
          dismissed?: boolean
          expires_at?: string | null
          id?: string
          suggestion_type?: string
          title?: string
          user_id?: string
        }
        Relationships: []
      }
      agent_talent_contracts: {
        Row: {
          agent_id: string
          commission_rate: number | null
          contract_duration_months: number | null
          created_at: string
          end_date: string | null
          id: string
          start_date: string | null
          status: string
          talent_id: string
          terms: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          agent_id: string
          commission_rate?: number | null
          contract_duration_months?: number | null
          created_at?: string
          end_date?: string | null
          id?: string
          start_date?: string | null
          status?: string
          talent_id: string
          terms?: string | null
          updated_at?: string
        }
        Update: {
          agent_id?: string
          commission_rate?: number | null
          contract_duration_months?: number | null
          created_at?: string
          end_date?: string | null
          id?: string
          start_date?: string | null
          status?: string
          talent_id?: string
          terms?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "agent_talent_contracts_agent_id_fkey"
            columns: ["agent_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "agent_talent_contracts_agent_id_fkey"
            columns: ["agent_id"]
            isOneToOne: false
            referencedRelation: "profiles_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "agent_talent_contracts_talent_id_fkey"
            columns: ["talent_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "agent_talent_contracts_talent_id_fkey"
            columns: ["talent_id"]
            isOneToOne: false
            referencedRelation: "profiles_public"
            referencedColumns: ["id"]
          },
        ]
      }
      ai_search_history: {
        Row: {
          created_at: string
          id: string
          query: string
          results: Json | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          query: string
          results?: Json | null
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          query?: string
          results?: Json | null
          user_id?: string
        }
        Relationships: []
      }
      assistant_action_log: {
        Row: {
          action: string
          created_at: string
          detail: string
          id: string
          result_path: string | null
          status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          action: string
          created_at?: string
          detail?: string
          id?: string
          result_path?: string | null
          status: string
          user_id?: string
        }
        Update: {
          action?: string
          created_at?: string
          detail?: string
          id?: string
          result_path?: string | null
          status?: string
          user_id?: string
        }
        Relationships: []
      }
      assistant_conversations: {
        Row: {
          created_at: string
          id: string
          title: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          title?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          title?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      assistant_messages: {
        Row: {
          content: string
          conversation_id: string
          created_at: string
          id: string
          role: string
        }
        ComputedFields: never
        Insert: {
          content: string
          conversation_id: string
          created_at?: string
          id?: string
          role?: string
        }
        Update: {
          content?: string
          conversation_id?: string
          created_at?: string
          id?: string
          role?: string
        }
        Relationships: [
          {
            foreignKeyName: "assistant_messages_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "assistant_conversations"
            referencedColumns: ["id"]
          },
        ]
      }
      categories: {
        Row: {
          created_at: string
          description: string | null
          icon: string | null
          id: string
          name: string
          name_fr: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          icon?: string | null
          id?: string
          name: string
          name_fr?: string | null
        }
        Update: {
          created_at?: string
          description?: string | null
          icon?: string | null
          id?: string
          name?: string
          name_fr?: string | null
        }
        Relationships: []
      }
      coin_transactions: {
        Row: {
          amount: number
          created_at: string
          id: string
          reason: string
          user_id: string
          xp_earned: number
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string
          id?: string
          reason: string
          user_id: string
          xp_earned?: number
        }
        Update: {
          amount?: number
          created_at?: string
          id?: string
          reason?: string
          user_id?: string
          xp_earned?: number
        }
        Relationships: []
      }
      comments: {
        Row: {
          content: string
          created_at: string
          id: string
          post_id: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          content: string
          created_at?: string
          id?: string
          post_id: string
          updated_at?: string
          user_id: string
        }
        Update: {
          content?: string
          created_at?: string
          id?: string
          post_id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "comments_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "comments_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "comments_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles_public"
            referencedColumns: ["id"]
          },
        ]
      }
      communities: {
        Row: {
          country: string | null
          created_at: string
          creator_id: string
          description: string | null
          id: string
          image_url: string | null
          is_private: boolean | null
          language: string | null
          last_activity_at: string
          members_count: number | null
          name: string
          rules: string | null
          topics: string[]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          country?: string | null
          created_at?: string
          creator_id: string
          description?: string | null
          id?: string
          image_url?: string | null
          is_private?: boolean | null
          language?: string | null
          last_activity_at?: string
          members_count?: number | null
          name: string
          rules?: string | null
          topics?: string[]
          updated_at?: string
        }
        Update: {
          country?: string | null
          created_at?: string
          creator_id?: string
          description?: string | null
          id?: string
          image_url?: string | null
          is_private?: boolean | null
          language?: string | null
          last_activity_at?: string
          members_count?: number | null
          name?: string
          rules?: string | null
          topics?: string[]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "communities_creator_id_fkey"
            columns: ["creator_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "communities_creator_id_fkey"
            columns: ["creator_id"]
            isOneToOne: false
            referencedRelation: "profiles_public"
            referencedColumns: ["id"]
          },
        ]
      }
      community_members: {
        Row: {
          community_id: string
          id: string
          joined_at: string
          role: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          community_id: string
          id?: string
          joined_at?: string
          role?: string | null
          user_id: string
        }
        Update: {
          community_id?: string
          id?: string
          joined_at?: string
          role?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "community_members_community_id_fkey"
            columns: ["community_id"]
            isOneToOne: false
            referencedRelation: "communities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "community_members_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "community_members_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles_public"
            referencedColumns: ["id"]
          },
        ]
      }
      connections: {
        Row: {
          connected_user_id: string
          created_at: string
          id: string
          status: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          connected_user_id: string
          created_at?: string
          id?: string
          status?: string | null
          user_id: string
        }
        Update: {
          connected_user_id?: string
          created_at?: string
          id?: string
          status?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "connections_connected_user_id_fkey"
            columns: ["connected_user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "connections_connected_user_id_fkey"
            columns: ["connected_user_id"]
            isOneToOne: false
            referencedRelation: "profiles_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "connections_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "connections_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles_public"
            referencedColumns: ["id"]
          },
        ]
      }
      conversation_participants: {
        Row: {
          conversation_id: string
          id: string
          joined_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          conversation_id: string
          id?: string
          joined_at?: string
          user_id: string
        }
        Update: {
          conversation_id?: string
          id?: string
          joined_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "conversation_participants_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "conversations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conversation_participants_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conversation_participants_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles_public"
            referencedColumns: ["id"]
          },
        ]
      }
      conversations: {
        Row: {
          created_at: string
          created_by: string | null
          id: string
          is_group: boolean
          name: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          id?: string
          is_group?: boolean
          name?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          id?: string
          is_group?: boolean
          name?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      course_enrollments: {
        Row: {
          completed: boolean | null
          course_id: string
          enrolled_at: string
          id: string
          progress: number | null
          student_id: string
        }
        ComputedFields: never
        Insert: {
          completed?: boolean | null
          course_id: string
          enrolled_at?: string
          id?: string
          progress?: number | null
          student_id: string
        }
        Update: {
          completed?: boolean | null
          course_id?: string
          enrolled_at?: string
          id?: string
          progress?: number | null
          student_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "course_enrollments_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "course_enrollments_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "course_enrollments_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "profiles_public"
            referencedColumns: ["id"]
          },
        ]
      }
      courses: {
        Row: {
          category: string | null
          community_id: string | null
          created_at: string
          description: string | null
          duration_hours: number | null
          id: string
          instructor_id: string
          level: string | null
          media_ids: string[] | null
          price: number | null
          skills: string[]
          thumbnail_url: string | null
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          category?: string | null
          community_id?: string | null
          created_at?: string
          description?: string | null
          duration_hours?: number | null
          id?: string
          instructor_id: string
          level?: string | null
          media_ids?: string[] | null
          price?: number | null
          skills?: string[]
          thumbnail_url?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          category?: string | null
          community_id?: string | null
          created_at?: string
          description?: string | null
          duration_hours?: number | null
          id?: string
          instructor_id?: string
          level?: string | null
          media_ids?: string[] | null
          price?: number | null
          skills?: string[]
          thumbnail_url?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "courses_community_id_fkey"
            columns: ["community_id"]
            isOneToOne: false
            referencedRelation: "communities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "courses_instructor_id_fkey"
            columns: ["instructor_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "courses_instructor_id_fkey"
            columns: ["instructor_id"]
            isOneToOne: false
            referencedRelation: "profiles_public"
            referencedColumns: ["id"]
          },
        ]
      }
      cv_verification_events: {
        Row: {
          action: string
          actor_id: string | null
          actor_role: string
          created_at: string
          id: string
          note: string | null
          verification_id: string
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_id?: string | null
          actor_role: string
          created_at?: string
          id?: string
          note?: string | null
          verification_id: string
        }
        Update: {
          action?: string
          actor_id?: string | null
          actor_role?: string
          created_at?: string
          id?: string
          note?: string | null
          verification_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "cv_verification_events_verification_id_fkey"
            columns: ["verification_id"]
            isOneToOne: false
            referencedRelation: "cv_verifications"
            referencedColumns: ["id"]
          },
        ]
      }
      cv_verifications: {
        Row: {
          contest_note: string | null
          contested_at: string | null
          created_at: string
          decided_at: string | null
          decided_by: string | null
          decided_role: string | null
          id: string
          item_id: string
          item_type: string
          organization_name: string
          organization_user_id: string | null
          reason: string | null
          status: string
          talent_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          contest_note?: string | null
          contested_at?: string | null
          created_at?: string
          decided_at?: string | null
          decided_by?: string | null
          decided_role?: string | null
          id?: string
          item_id: string
          item_type: string
          organization_name: string
          organization_user_id?: string | null
          reason?: string | null
          status?: string
          talent_id: string
          updated_at?: string
        }
        Update: {
          contest_note?: string | null
          contested_at?: string | null
          created_at?: string
          decided_at?: string | null
          decided_by?: string | null
          decided_role?: string | null
          id?: string
          item_id?: string
          item_type?: string
          organization_name?: string
          organization_user_id?: string | null
          reason?: string | null
          status?: string
          talent_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "cv_verifications_organization_user_id_fkey"
            columns: ["organization_user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cv_verifications_organization_user_id_fkey"
            columns: ["organization_user_id"]
            isOneToOne: false
            referencedRelation: "profiles_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cv_verifications_talent_id_fkey"
            columns: ["talent_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cv_verifications_talent_id_fkey"
            columns: ["talent_id"]
            isOneToOne: false
            referencedRelation: "profiles_public"
            referencedColumns: ["id"]
          },
        ]
      }
      event_attendees: {
        Row: {
          created_at: string
          event_id: string
          id: string
          status: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          event_id: string
          id?: string
          status?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          event_id?: string
          id?: string
          status?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "event_attendees_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_attendees_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_attendees_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles_public"
            referencedColumns: ["id"]
          },
        ]
      }
      events: {
        Row: {
          attendees_count: number | null
          capacity: number | null
          category_id: string | null
          community_id: string | null
          created_at: string
          created_by: string | null
          description: string | null
          end_date: string
          id: string
          image_url: string | null
          is_virtual: boolean | null
          latitude: number | null
          location: string | null
          longitude: number | null
          media_ids: string[] | null
          organizer_id: string
          publication_identity: string
          start_date: string
          status: string
          subcategory_id: string | null
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          attendees_count?: number | null
          capacity?: number | null
          category_id?: string | null
          community_id?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          end_date: string
          id?: string
          image_url?: string | null
          is_virtual?: boolean | null
          latitude?: number | null
          location?: string | null
          longitude?: number | null
          media_ids?: string[] | null
          organizer_id: string
          publication_identity?: string
          start_date: string
          status?: string
          subcategory_id?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          attendees_count?: number | null
          capacity?: number | null
          category_id?: string | null
          community_id?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          end_date?: string
          id?: string
          image_url?: string | null
          is_virtual?: boolean | null
          latitude?: number | null
          location?: string | null
          longitude?: number | null
          media_ids?: string[] | null
          organizer_id?: string
          publication_identity?: string
          start_date?: string
          status?: string
          subcategory_id?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "events_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "yat_categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "events_community_id_fkey"
            columns: ["community_id"]
            isOneToOne: false
            referencedRelation: "communities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "events_organizer_id_fkey"
            columns: ["organizer_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "events_organizer_id_fkey"
            columns: ["organizer_id"]
            isOneToOne: false
            referencedRelation: "profiles_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "events_subcategory_id_fkey"
            columns: ["subcategory_id"]
            isOneToOne: false
            referencedRelation: "yat_subcategories"
            referencedColumns: ["id"]
          },
        ]
      }
      job_applications: {
        Row: {
          applicant_id: string
          cover_letter: string | null
          created_at: string
          id: string
          job_id: string
          resume_url: string | null
          status: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          applicant_id: string
          cover_letter?: string | null
          created_at?: string
          id?: string
          job_id: string
          resume_url?: string | null
          status?: string | null
          updated_at?: string
        }
        Update: {
          applicant_id?: string
          cover_letter?: string | null
          created_at?: string
          id?: string
          job_id?: string
          resume_url?: string | null
          status?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "job_applications_applicant_id_fkey"
            columns: ["applicant_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "job_applications_applicant_id_fkey"
            columns: ["applicant_id"]
            isOneToOne: false
            referencedRelation: "profiles_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "job_applications_job_id_fkey"
            columns: ["job_id"]
            isOneToOne: false
            referencedRelation: "job_postings"
            referencedColumns: ["id"]
          },
        ]
      }
      job_postings: {
        Row: {
          application_deadline: string | null
          benefits: string[] | null
          city: string | null
          community_id: string | null
          country: string | null
          created_at: string
          description: string
          experience_level: string | null
          id: string
          job_type: string | null
          location: string | null
          min_experience_years: number | null
          organization_id: string
          required_skills: string[]
          requirements: string[] | null
          salary_range: string | null
          start_availability: string | null
          status: string | null
          title: string
          updated_at: string
          work_mode: string | null
        }
        ComputedFields: never
        Insert: {
          application_deadline?: string | null
          benefits?: string[] | null
          city?: string | null
          community_id?: string | null
          country?: string | null
          created_at?: string
          description: string
          experience_level?: string | null
          id?: string
          job_type?: string | null
          location?: string | null
          min_experience_years?: number | null
          organization_id: string
          required_skills?: string[]
          requirements?: string[] | null
          salary_range?: string | null
          start_availability?: string | null
          status?: string | null
          title: string
          updated_at?: string
          work_mode?: string | null
        }
        Update: {
          application_deadline?: string | null
          benefits?: string[] | null
          city?: string | null
          community_id?: string | null
          country?: string | null
          created_at?: string
          description?: string
          experience_level?: string | null
          id?: string
          job_type?: string | null
          location?: string | null
          min_experience_years?: number | null
          organization_id?: string
          required_skills?: string[]
          requirements?: string[] | null
          salary_range?: string | null
          start_availability?: string | null
          status?: string | null
          title?: string
          updated_at?: string
          work_mode?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "job_postings_community_id_fkey"
            columns: ["community_id"]
            isOneToOne: false
            referencedRelation: "communities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "job_postings_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "job_postings_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "profiles_public"
            referencedColumns: ["id"]
          },
        ]
      }
      live_streams: {
        Row: {
          category: string | null
          created_at: string
          description: string | null
          ended_at: string | null
          id: string
          is_live: boolean | null
          started_at: string | null
          stream_key: string | null
          streamer_id: string
          thumbnail_url: string | null
          title: string
          viewer_count: number | null
        }
        ComputedFields: never
        Insert: {
          category?: string | null
          created_at?: string
          description?: string | null
          ended_at?: string | null
          id?: string
          is_live?: boolean | null
          started_at?: string | null
          stream_key?: string | null
          streamer_id: string
          thumbnail_url?: string | null
          title: string
          viewer_count?: number | null
        }
        Update: {
          category?: string | null
          created_at?: string
          description?: string | null
          ended_at?: string | null
          id?: string
          is_live?: boolean | null
          started_at?: string | null
          stream_key?: string | null
          streamer_id?: string
          thumbnail_url?: string | null
          title?: string
          viewer_count?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "live_streams_streamer_id_fkey"
            columns: ["streamer_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "live_streams_streamer_id_fkey"
            columns: ["streamer_id"]
            isOneToOne: false
            referencedRelation: "profiles_public"
            referencedColumns: ["id"]
          },
        ]
      }
      marketplace_listings: {
        Row: {
          category: string
          condition: string | null
          created_at: string
          created_by: string | null
          currency: string
          description: string | null
          id: string
          likes_count: number
          location: string | null
          media_ids: string[] | null
          media_urls: string[] | null
          original_price: number | null
          price: number
          publication_identity: string
          status: string
          stock_status: string
          title: string
          type: string
          updated_at: string
          user_id: string
          views_count: number
        }
        ComputedFields: never
        Insert: {
          category?: string
          condition?: string | null
          created_at?: string
          created_by?: string | null
          currency?: string
          description?: string | null
          id?: string
          likes_count?: number
          location?: string | null
          media_ids?: string[] | null
          media_urls?: string[] | null
          original_price?: number | null
          price?: number
          publication_identity?: string
          status?: string
          stock_status?: string
          title: string
          type?: string
          updated_at?: string
          user_id: string
          views_count?: number
        }
        Update: {
          category?: string
          condition?: string | null
          created_at?: string
          created_by?: string | null
          currency?: string
          description?: string | null
          id?: string
          likes_count?: number
          location?: string | null
          media_ids?: string[] | null
          media_urls?: string[] | null
          original_price?: number | null
          price?: number
          publication_identity?: string
          status?: string
          stock_status?: string
          title?: string
          type?: string
          updated_at?: string
          user_id?: string
          views_count?: number
        }
        Relationships: []
      }
      marketplace_shops: {
        Row: {
          created_at: string
          created_by: string | null
          description: string | null
          id: string
          image_url: string | null
          name: string
          publication_identity: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          image_url?: string | null
          name: string
          publication_identity?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          image_url?: string | null
          name?: string
          publication_identity?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "marketplace_shops_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "marketplace_shops_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles_public"
            referencedColumns: ["id"]
          },
        ]
      }
      media_comment_likes: {
        Row: {
          comment_id: string
          created_at: string
          id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          comment_id: string
          created_at?: string
          id?: string
          user_id: string
        }
        Update: {
          comment_id?: string
          created_at?: string
          id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "media_comment_likes_comment_id_fkey"
            columns: ["comment_id"]
            isOneToOne: false
            referencedRelation: "media_comments"
            referencedColumns: ["id"]
          },
        ]
      }
      media_comments: {
        Row: {
          content: string
          created_at: string
          id: string
          media_id: string
          parent_id: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          content: string
          created_at?: string
          id?: string
          media_id: string
          parent_id?: string | null
          user_id: string
        }
        Update: {
          content?: string
          created_at?: string
          id?: string
          media_id?: string
          parent_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "media_comments_media_id_fkey"
            columns: ["media_id"]
            isOneToOne: false
            referencedRelation: "talent_media"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "media_comments_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "media_comments"
            referencedColumns: ["id"]
          },
        ]
      }
      media_follows: {
        Row: {
          created_at: string
          creator_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          creator_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          creator_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "media_follows_creator_id_fkey"
            columns: ["creator_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "media_follows_creator_id_fkey"
            columns: ["creator_id"]
            isOneToOne: false
            referencedRelation: "profiles_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "media_follows_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "media_follows_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles_public"
            referencedColumns: ["id"]
          },
        ]
      }
      media_likes: {
        Row: {
          created_at: string
          id: string
          media_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          media_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          media_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "media_likes_media_id_fkey"
            columns: ["media_id"]
            isOneToOne: false
            referencedRelation: "talent_media"
            referencedColumns: ["id"]
          },
        ]
      }
      media_playlists: {
        Row: {
          created_at: string
          id: string
          media_ids: string[]
          title: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          media_ids?: string[]
          title: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          media_ids?: string[]
          title?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "media_playlists_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "media_playlists_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles_public"
            referencedColumns: ["id"]
          },
        ]
      }
      media_watch_history: {
        Row: {
          media_id: string
          position_seconds: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          media_id: string
          position_seconds?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          media_id?: string
          position_seconds?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "media_watch_history_media_id_fkey"
            columns: ["media_id"]
            isOneToOne: false
            referencedRelation: "talent_media"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "media_watch_history_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "media_watch_history_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles_public"
            referencedColumns: ["id"]
          },
        ]
      }
      messages: {
        Row: {
          content: string
          conversation_id: string
          created_at: string
          forwarded_from_id: string | null
          id: string
          media_type: string | null
          media_url: string | null
          read: boolean | null
          sender_id: string
        }
        ComputedFields: never
        Insert: {
          content: string
          conversation_id: string
          created_at?: string
          forwarded_from_id?: string | null
          id?: string
          media_type?: string | null
          media_url?: string | null
          read?: boolean | null
          sender_id: string
        }
        Update: {
          content?: string
          conversation_id?: string
          created_at?: string
          forwarded_from_id?: string | null
          id?: string
          media_type?: string | null
          media_url?: string | null
          read?: boolean | null
          sender_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "messages_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "conversations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "messages_sender_id_fkey"
            columns: ["sender_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "messages_sender_id_fkey"
            columns: ["sender_id"]
            isOneToOne: false
            referencedRelation: "profiles_public"
            referencedColumns: ["id"]
          },
        ]
      }
      moderation_reports: {
        Row: {
          categories: string[] | null
          content_excerpt: string | null
          content_id: string | null
          content_type: string
          created_at: string
          id: string
          metadata: Json | null
          reason: string | null
          reported_user_id: string | null
          reporter_user_id: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          risk_level: string
          risk_score: number
          source: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          categories?: string[] | null
          content_excerpt?: string | null
          content_id?: string | null
          content_type: string
          created_at?: string
          id?: string
          metadata?: Json | null
          reason?: string | null
          reported_user_id?: string | null
          reporter_user_id?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          risk_level?: string
          risk_score?: number
          source?: string
          status?: string
          updated_at?: string
        }
        Update: {
          categories?: string[] | null
          content_excerpt?: string | null
          content_id?: string | null
          content_type?: string
          created_at?: string
          id?: string
          metadata?: Json | null
          reason?: string | null
          reported_user_id?: string | null
          reporter_user_id?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          risk_level?: string
          risk_score?: number
          source?: string
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      music_albums: {
        Row: {
          cover_url: string | null
          created_at: string
          description: string | null
          id: string
          title: string
          updated_at: string
          user_id: string
          year: number | null
        }
        ComputedFields: never
        Insert: {
          cover_url?: string | null
          created_at?: string
          description?: string | null
          id?: string
          title: string
          updated_at?: string
          user_id: string
          year?: number | null
        }
        Update: {
          cover_url?: string | null
          created_at?: string
          description?: string | null
          id?: string
          title?: string
          updated_at?: string
          user_id?: string
          year?: number | null
        }
        Relationships: []
      }
      music_likes: {
        Row: {
          created_at: string
          id: string
          track_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          track_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          track_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "music_likes_track_id_fkey"
            columns: ["track_id"]
            isOneToOne: false
            referencedRelation: "music_tracks"
            referencedColumns: ["id"]
          },
        ]
      }
      music_playlist_tracks: {
        Row: {
          added_by: string
          created_at: string
          id: string
          playlist_id: string
          position: number
          track_id: string
        }
        ComputedFields: never
        Insert: {
          added_by: string
          created_at?: string
          id?: string
          playlist_id: string
          position?: number
          track_id: string
        }
        Update: {
          added_by?: string
          created_at?: string
          id?: string
          playlist_id?: string
          position?: number
          track_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "music_playlist_tracks_playlist_id_fkey"
            columns: ["playlist_id"]
            isOneToOne: false
            referencedRelation: "music_playlists"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "music_playlist_tracks_track_id_fkey"
            columns: ["track_id"]
            isOneToOne: false
            referencedRelation: "music_tracks"
            referencedColumns: ["id"]
          },
        ]
      }
      music_playlists: {
        Row: {
          cover_url: string | null
          created_at: string
          id: string
          is_public: boolean
          title: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          cover_url?: string | null
          created_at?: string
          id?: string
          is_public?: boolean
          title: string
          updated_at?: string
          user_id: string
        }
        Update: {
          cover_url?: string | null
          created_at?: string
          id?: string
          is_public?: boolean
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      music_plays: {
        Row: {
          created_at: string
          id: string
          listened_seconds: number
          track_id: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          listened_seconds?: number
          track_id: string
          user_id?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          listened_seconds?: number
          track_id?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "music_plays_track_id_fkey"
            columns: ["track_id"]
            isOneToOne: false
            referencedRelation: "music_tracks"
            referencedColumns: ["id"]
          },
        ]
      }
      music_tracks: {
        Row: {
          album_id: string | null
          artist_name: string | null
          audio_url: string
          country: string | null
          cover_path: string | null
          cover_url: string | null
          created_at: string
          credits: string | null
          description: string | null
          download_allowed: boolean
          duration_seconds: number | null
          featured: boolean
          genre: string | null
          id: string
          language: string | null
          likes_count: number
          moderation_status: string
          origin: string
          plays_count: number
          storage_path: string | null
          style: string | null
          tags: string[] | null
          title: string
          updated_at: string
          user_id: string
          visibility: string
        }
        ComputedFields: never
        Insert: {
          album_id?: string | null
          artist_name?: string | null
          audio_url: string
          country?: string | null
          cover_path?: string | null
          cover_url?: string | null
          created_at?: string
          credits?: string | null
          description?: string | null
          download_allowed?: boolean
          duration_seconds?: number | null
          featured?: boolean
          genre?: string | null
          id?: string
          language?: string | null
          likes_count?: number
          moderation_status?: string
          origin?: string
          plays_count?: number
          storage_path?: string | null
          style?: string | null
          tags?: string[] | null
          title: string
          updated_at?: string
          user_id: string
          visibility?: string
        }
        Update: {
          album_id?: string | null
          artist_name?: string | null
          audio_url?: string
          country?: string | null
          cover_path?: string | null
          cover_url?: string | null
          created_at?: string
          credits?: string | null
          description?: string | null
          download_allowed?: boolean
          duration_seconds?: number | null
          featured?: boolean
          genre?: string | null
          id?: string
          language?: string | null
          likes_count?: number
          moderation_status?: string
          origin?: string
          plays_count?: number
          storage_path?: string | null
          style?: string | null
          tags?: string[] | null
          title?: string
          updated_at?: string
          user_id?: string
          visibility?: string
        }
        Relationships: [
          {
            foreignKeyName: "music_tracks_album_id_fkey"
            columns: ["album_id"]
            isOneToOne: false
            referencedRelation: "music_albums"
            referencedColumns: ["id"]
          },
        ]
      }
      notification_preferences: {
        Row: {
          muted_types: string[]
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          muted_types?: string[]
          updated_at?: string
          user_id: string
        }
        Update: {
          muted_types?: string[]
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      notifications: {
        Row: {
          created_at: string
          id: string
          link: string | null
          message: string | null
          read: boolean | null
          title: string
          type: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          link?: string | null
          message?: string | null
          read?: boolean | null
          title: string
          type: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          link?: string | null
          message?: string | null
          read?: boolean | null
          title?: string
          type?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notifications_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notifications_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles_public"
            referencedColumns: ["id"]
          },
        ]
      }
      organization_profiles: {
        Row: {
          company_name: string
          company_size: string | null
          created_at: string
          description: string | null
          founded_year: number | null
          headquarters: string | null
          id: string
          industry: string | null
          linkedin_url: string | null
          logo_url: string | null
          updated_at: string
          user_id: string
          verified: boolean | null
          website_url: string | null
        }
        ComputedFields: never
        Insert: {
          company_name: string
          company_size?: string | null
          created_at?: string
          description?: string | null
          founded_year?: number | null
          headquarters?: string | null
          id?: string
          industry?: string | null
          linkedin_url?: string | null
          logo_url?: string | null
          updated_at?: string
          user_id: string
          verified?: boolean | null
          website_url?: string | null
        }
        Update: {
          company_name?: string
          company_size?: string | null
          created_at?: string
          description?: string | null
          founded_year?: number | null
          headquarters?: string | null
          id?: string
          industry?: string | null
          linkedin_url?: string | null
          logo_url?: string | null
          updated_at?: string
          user_id?: string
          verified?: boolean | null
          website_url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "organization_profiles_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "organization_profiles_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles_public"
            referencedColumns: ["id"]
          },
        ]
      }
      page_comments: {
        Row: {
          content: string
          created_at: string
          id: string
          page_id: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          content: string
          created_at?: string
          id?: string
          page_id: string
          updated_at?: string
          user_id: string
        }
        Update: {
          content?: string
          created_at?: string
          id?: string
          page_id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      page_likes: {
        Row: {
          created_at: string
          id: string
          page_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          page_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          page_id?: string
          user_id?: string
        }
        Relationships: []
      }
      post_drafts: {
        Row: {
          category: string | null
          content: string | null
          created_at: string
          draft_type: string
          id: string
          media_urls: string[] | null
          poll_options: string[] | null
          poll_question: string | null
          scheduled_for: string | null
          title: string | null
          updated_at: string
          user_id: string
          visibility: string
        }
        ComputedFields: never
        Insert: {
          category?: string | null
          content?: string | null
          created_at?: string
          draft_type?: string
          id?: string
          media_urls?: string[] | null
          poll_options?: string[] | null
          poll_question?: string | null
          scheduled_for?: string | null
          title?: string | null
          updated_at?: string
          user_id: string
          visibility?: string
        }
        Update: {
          category?: string | null
          content?: string | null
          created_at?: string
          draft_type?: string
          id?: string
          media_urls?: string[] | null
          poll_options?: string[] | null
          poll_question?: string | null
          scheduled_for?: string | null
          title?: string | null
          updated_at?: string
          user_id?: string
          visibility?: string
        }
        Relationships: []
      }
      post_likes: {
        Row: {
          created_at: string
          id: string
          post_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          post_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          post_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "post_likes_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "post_likes_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "post_likes_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles_public"
            referencedColumns: ["id"]
          },
        ]
      }
      post_shares: {
        Row: {
          channel: string | null
          created_at: string
          id: string
          post_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          channel?: string | null
          created_at?: string
          id?: string
          post_id: string
          user_id: string
        }
        Update: {
          channel?: string | null
          created_at?: string
          id?: string
          post_id?: string
          user_id?: string
        }
        Relationships: []
      }
      posts: {
        Row: {
          comments_count: number | null
          community_id: string | null
          content: string
          course_id: string | null
          created_at: string
          created_by: string | null
          event_id: string | null
          external_source_platform: string | null
          external_source_url: string | null
          id: string
          is_published: boolean
          job_id: string | null
          likes_count: number | null
          linked_profile_id: string | null
          media_urls: string[] | null
          publication_identity: string
          scheduled_for: string | null
          share_token: string | null
          shares_count: number
          status: string
          talent_request_id: string | null
          updated_at: string
          user_id: string
          visibility: string
        }
        ComputedFields: never
        Insert: {
          comments_count?: number | null
          community_id?: string | null
          content: string
          course_id?: string | null
          created_at?: string
          created_by?: string | null
          event_id?: string | null
          external_source_platform?: string | null
          external_source_url?: string | null
          id?: string
          is_published?: boolean
          job_id?: string | null
          likes_count?: number | null
          linked_profile_id?: string | null
          media_urls?: string[] | null
          publication_identity?: string
          scheduled_for?: string | null
          share_token?: string | null
          shares_count?: number
          status?: string
          talent_request_id?: string | null
          updated_at?: string
          user_id: string
          visibility?: string
        }
        Update: {
          comments_count?: number | null
          community_id?: string | null
          content?: string
          course_id?: string | null
          created_at?: string
          created_by?: string | null
          event_id?: string | null
          external_source_platform?: string | null
          external_source_url?: string | null
          id?: string
          is_published?: boolean
          job_id?: string | null
          likes_count?: number | null
          linked_profile_id?: string | null
          media_urls?: string[] | null
          publication_identity?: string
          scheduled_for?: string | null
          share_token?: string | null
          shares_count?: number
          status?: string
          talent_request_id?: string | null
          updated_at?: string
          user_id?: string
          visibility?: string
        }
        Relationships: [
          {
            foreignKeyName: "posts_community_id_fkey"
            columns: ["community_id"]
            isOneToOne: false
            referencedRelation: "communities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "posts_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "posts_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "posts_job_id_fkey"
            columns: ["job_id"]
            isOneToOne: false
            referencedRelation: "job_postings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "posts_linked_profile_id_fkey"
            columns: ["linked_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "posts_linked_profile_id_fkey"
            columns: ["linked_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "posts_talent_request_id_fkey"
            columns: ["talent_request_id"]
            isOneToOne: false
            referencedRelation: "talent_requests"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "posts_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "posts_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles_public"
            referencedColumns: ["id"]
          },
        ]
      }
      profile_badges: {
        Row: {
          badge_type: string
          created_at: string
          granted_by: string | null
          id: string
          request_id: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          badge_type: string
          created_at?: string
          granted_by?: string | null
          id?: string
          request_id?: string | null
          user_id: string
        }
        Update: {
          badge_type?: string
          created_at?: string
          granted_by?: string | null
          id?: string
          request_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "profile_badges_request_id_fkey"
            columns: ["request_id"]
            isOneToOne: false
            referencedRelation: "verification_requests"
            referencedColumns: ["id"]
          },
        ]
      }
      profile_change_history: {
        Row: {
          action: string
          actor_id: string | null
          actor_role: string
          after: Json | null
          before: Json | null
          changed_fields: string[]
          created_at: string
          id: string
          item_id: string | null
          profile_id: string
          section: string
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_id?: string | null
          actor_role: string
          after?: Json | null
          before?: Json | null
          changed_fields?: string[]
          created_at?: string
          id?: string
          item_id?: string | null
          profile_id: string
          section: string
        }
        Update: {
          action?: string
          actor_id?: string | null
          actor_role?: string
          after?: Json | null
          before?: Json | null
          changed_fields?: string[]
          created_at?: string
          id?: string
          item_id?: string | null
          profile_id?: string
          section?: string
        }
        Relationships: [
          {
            foreignKeyName: "profile_change_history_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "profile_change_history_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles_public"
            referencedColumns: ["id"]
          },
        ]
      }
      profile_sources: {
        Row: {
          auto_import_posts: boolean
          auto_sync: boolean
          created_at: string
          error_message: string | null
          extracted_data: Json | null
          id: string
          label: string | null
          last_import_at: string | null
          last_synced_at: string | null
          platform: string | null
          source_type: string
          status: string
          updated_at: string
          url: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          auto_import_posts?: boolean
          auto_sync?: boolean
          created_at?: string
          error_message?: string | null
          extracted_data?: Json | null
          id?: string
          label?: string | null
          last_import_at?: string | null
          last_synced_at?: string | null
          platform?: string | null
          source_type?: string
          status?: string
          updated_at?: string
          url: string
          user_id: string
        }
        Update: {
          auto_import_posts?: boolean
          auto_sync?: boolean
          created_at?: string
          error_message?: string | null
          extracted_data?: Json | null
          id?: string
          label?: string | null
          last_import_at?: string | null
          last_synced_at?: string | null
          platform?: string | null
          source_type?: string
          status?: string
          updated_at?: string
          url?: string
          user_id?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          about_me: string | null
          availability: string | null
          avatar_url: string | null
          bio: string | null
          birthday: string | null
          category_id: string | null
          city: string | null
          country: string | null
          cover_photo_url: string | null
          created_at: string
          email: string
          id: string
          languages: string[] | null
          latitude: number | null
          location: string | null
          longitude: number | null
          name: string
          phone: string | null
          platform_rating: number | null
          professional_title: string | null
          rating_count: number | null
          sport_type: string | null
          talent_level: string | null
          updated_at: string
          user_type: string
          website: string | null
        }
        ComputedFields: never
        Insert: {
          about_me?: string | null
          availability?: string | null
          avatar_url?: string | null
          bio?: string | null
          birthday?: string | null
          category_id?: string | null
          city?: string | null
          country?: string | null
          cover_photo_url?: string | null
          created_at?: string
          email: string
          id: string
          languages?: string[] | null
          latitude?: number | null
          location?: string | null
          longitude?: number | null
          name: string
          phone?: string | null
          platform_rating?: number | null
          professional_title?: string | null
          rating_count?: number | null
          sport_type?: string | null
          talent_level?: string | null
          updated_at?: string
          user_type: string
          website?: string | null
        }
        Update: {
          about_me?: string | null
          availability?: string | null
          avatar_url?: string | null
          bio?: string | null
          birthday?: string | null
          category_id?: string | null
          city?: string | null
          country?: string | null
          cover_photo_url?: string | null
          created_at?: string
          email?: string
          id?: string
          languages?: string[] | null
          latitude?: number | null
          location?: string | null
          longitude?: number | null
          name?: string
          phone?: string | null
          platform_rating?: number | null
          professional_title?: string | null
          rating_count?: number | null
          sport_type?: string | null
          talent_level?: string | null
          updated_at?: string
          user_type?: string
          website?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "profiles_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
        ]
      }
      saved_items: {
        Row: {
          created_at: string
          id: string
          item_id: string
          item_type: string
          link: string | null
          title: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          item_id: string
          item_type: string
          link?: string | null
          title?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          item_id?: string
          item_type?: string
          link?: string | null
          title?: string | null
          user_id?: string
        }
        Relationships: []
      }
      saved_profiles: {
        Row: {
          created_at: string
          id: string
          note: string | null
          saved_user_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          note?: string | null
          saved_user_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          note?: string | null
          saved_user_id?: string
          user_id?: string
        }
        Relationships: []
      }
      short_engagements: {
        Row: {
          created_at: string
          id: string
          liked: boolean
          media_id: string
          passed: boolean
          updated_at: string
          user_id: string
          view_count: number
          watch_seconds: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          liked?: boolean
          media_id: string
          passed?: boolean
          updated_at?: string
          user_id: string
          view_count?: number
          watch_seconds?: number
        }
        Update: {
          created_at?: string
          id?: string
          liked?: boolean
          media_id?: string
          passed?: boolean
          updated_at?: string
          user_id?: string
          view_count?: number
          watch_seconds?: number
        }
        Relationships: [
          {
            foreignKeyName: "short_engagements_media_id_fkey"
            columns: ["media_id"]
            isOneToOne: false
            referencedRelation: "talent_media"
            referencedColumns: ["id"]
          },
        ]
      }
      skills: {
        Row: {
          category: string | null
          created_at: string
          id: string
          name: string
        }
        ComputedFields: never
        Insert: {
          category?: string | null
          created_at?: string
          id?: string
          name: string
        }
        Update: {
          category?: string | null
          created_at?: string
          id?: string
          name?: string
        }
        Relationships: []
      }
      stories: {
        Row: {
          background_color: string | null
          created_at: string
          expires_at: string
          id: string
          media_items: NonNullable<Json>
          media_url: string | null
          stickers: Json | null
          text_overlay: string | null
          user_id: string
          views_count: number | null
        }
        ComputedFields: never
        Insert: {
          background_color?: string | null
          created_at?: string
          expires_at?: string
          id?: string
          media_items?: NonNullable<Json>
          media_url?: string | null
          stickers?: Json | null
          text_overlay?: string | null
          user_id: string
          views_count?: number | null
        }
        Update: {
          background_color?: string | null
          created_at?: string
          expires_at?: string
          id?: string
          media_items?: NonNullable<Json>
          media_url?: string | null
          stickers?: Json | null
          text_overlay?: string | null
          user_id?: string
          views_count?: number | null
        }
        Relationships: []
      }
      story_comments: {
        Row: {
          content: string
          created_at: string
          id: string
          story_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          content: string
          created_at?: string
          id?: string
          story_id: string
          user_id: string
        }
        Update: {
          content?: string
          created_at?: string
          id?: string
          story_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "story_comments_story_id_fkey"
            columns: ["story_id"]
            isOneToOne: false
            referencedRelation: "stories"
            referencedColumns: ["id"]
          },
        ]
      }
      talent_achievements: {
        Row: {
          achievement_type: string | null
          category: string | null
          created_at: string
          date: string | null
          description: string | null
          external_link: string | null
          id: string
          level: string | null
          source: string
          source_ref: string | null
          title: string
          user_id: string
          visibility: string
        }
        ComputedFields: never
        Insert: {
          achievement_type?: string | null
          category?: string | null
          created_at?: string
          date?: string | null
          description?: string | null
          external_link?: string | null
          id?: string
          level?: string | null
          source?: string
          source_ref?: string | null
          title: string
          user_id: string
          visibility?: string
        }
        Update: {
          achievement_type?: string | null
          category?: string | null
          created_at?: string
          date?: string | null
          description?: string | null
          external_link?: string | null
          id?: string
          level?: string | null
          source?: string
          source_ref?: string | null
          title?: string
          user_id?: string
          visibility?: string
        }
        Relationships: []
      }
      talent_education: {
        Row: {
          created_at: string
          degree: string | null
          description: string | null
          education_type: string
          end_year: number | null
          field_of_study: string | null
          id: string
          institution: string
          is_current: boolean | null
          source: string
          source_ref: string | null
          start_year: number | null
          user_id: string
          visibility: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          degree?: string | null
          description?: string | null
          education_type?: string
          end_year?: number | null
          field_of_study?: string | null
          id?: string
          institution: string
          is_current?: boolean | null
          source?: string
          source_ref?: string | null
          start_year?: number | null
          user_id: string
          visibility?: string
        }
        Update: {
          created_at?: string
          degree?: string | null
          description?: string | null
          education_type?: string
          end_year?: number | null
          field_of_study?: string | null
          id?: string
          institution?: string
          is_current?: boolean | null
          source?: string
          source_ref?: string | null
          start_year?: number | null
          user_id?: string
          visibility?: string
        }
        Relationships: []
      }
      talent_experiences: {
        Row: {
          city: string | null
          country: string | null
          created_at: string
          description: string | null
          end_date: string | null
          id: string
          is_current: boolean
          organization: string | null
          organization_user_id: string | null
          source: string
          source_ref: string | null
          start_date: string | null
          title: string
          updated_at: string
          user_id: string
          visibility: string
        }
        ComputedFields: never
        Insert: {
          city?: string | null
          country?: string | null
          created_at?: string
          description?: string | null
          end_date?: string | null
          id?: string
          is_current?: boolean
          organization?: string | null
          organization_user_id?: string | null
          source?: string
          source_ref?: string | null
          start_date?: string | null
          title: string
          updated_at?: string
          user_id: string
          visibility?: string
        }
        Update: {
          city?: string | null
          country?: string | null
          created_at?: string
          description?: string | null
          end_date?: string | null
          id?: string
          is_current?: boolean
          organization?: string | null
          organization_user_id?: string | null
          source?: string
          source_ref?: string | null
          start_date?: string | null
          title?: string
          updated_at?: string
          user_id?: string
          visibility?: string
        }
        Relationships: [
          {
            foreignKeyName: "talent_experiences_organization_user_id_fkey"
            columns: ["organization_user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "talent_experiences_organization_user_id_fkey"
            columns: ["organization_user_id"]
            isOneToOne: false
            referencedRelation: "profiles_public"
            referencedColumns: ["id"]
          },
        ]
      }
      talent_media: {
        Row: {
          category: string | null
          country: string | null
          cover_path: string | null
          cover_url: string | null
          created_at: string
          credits: string | null
          description: string | null
          duration_seconds: number | null
          featured: boolean
          id: string
          is_short: boolean
          item_date: string | null
          language: string | null
          media_type: string
          moderation_status: string
          storage_path: string | null
          subcategory_id: string | null
          subtitle_path: string | null
          subtitle_url: string | null
          tags: string[] | null
          title: string | null
          url: string
          user_id: string
          viewers_count: number
          visibility: string
        }
        ComputedFields: never
        Insert: {
          category?: string | null
          country?: string | null
          cover_path?: string | null
          cover_url?: string | null
          created_at?: string
          credits?: string | null
          description?: string | null
          duration_seconds?: number | null
          featured?: boolean
          id?: string
          is_short?: boolean
          item_date?: string | null
          language?: string | null
          media_type: string
          moderation_status?: string
          storage_path?: string | null
          subcategory_id?: string | null
          subtitle_path?: string | null
          subtitle_url?: string | null
          tags?: string[] | null
          title?: string | null
          url: string
          user_id: string
          viewers_count?: number
          visibility?: string
        }
        Update: {
          category?: string | null
          country?: string | null
          cover_path?: string | null
          cover_url?: string | null
          created_at?: string
          credits?: string | null
          description?: string | null
          duration_seconds?: number | null
          featured?: boolean
          id?: string
          is_short?: boolean
          item_date?: string | null
          language?: string | null
          media_type?: string
          moderation_status?: string
          storage_path?: string | null
          subcategory_id?: string | null
          subtitle_path?: string | null
          subtitle_url?: string | null
          tags?: string[] | null
          title?: string | null
          url?: string
          user_id?: string
          viewers_count?: number
          visibility?: string
        }
        Relationships: [
          {
            foreignKeyName: "talent_media_subcategory_id_fkey"
            columns: ["subcategory_id"]
            isOneToOne: false
            referencedRelation: "yat_subcategories"
            referencedColumns: ["id"]
          },
        ]
      }
      talent_presence: {
        Row: {
          bio: string | null
          created_at: string
          featured: boolean | null
          id: string
          is_active: boolean | null
          section: string
          skills: string[] | null
          updated_at: string
          user_id: string
          visibility: string | null
        }
        ComputedFields: never
        Insert: {
          bio?: string | null
          created_at?: string
          featured?: boolean | null
          id?: string
          is_active?: boolean | null
          section: string
          skills?: string[] | null
          updated_at?: string
          user_id: string
          visibility?: string | null
        }
        Update: {
          bio?: string | null
          created_at?: string
          featured?: boolean | null
          id?: string
          is_active?: boolean | null
          section?: string
          skills?: string[] | null
          updated_at?: string
          user_id?: string
          visibility?: string | null
        }
        Relationships: []
      }
      talent_profiles: {
        Row: {
          availability: string | null
          certifications: string[] | null
          created_at: string
          experience_years: number | null
          hourly_rate: number | null
          id: string
          languages: string[] | null
          portfolio_url: string | null
          resume_url: string | null
          skills: string[] | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          availability?: string | null
          certifications?: string[] | null
          created_at?: string
          experience_years?: number | null
          hourly_rate?: number | null
          id?: string
          languages?: string[] | null
          portfolio_url?: string | null
          resume_url?: string | null
          skills?: string[] | null
          updated_at?: string
          user_id: string
        }
        Update: {
          availability?: string | null
          certifications?: string[] | null
          created_at?: string
          experience_years?: number | null
          hourly_rate?: number | null
          id?: string
          languages?: string[] | null
          portfolio_url?: string | null
          resume_url?: string | null
          skills?: string[] | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "talent_profiles_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "talent_profiles_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles_public"
            referencedColumns: ["id"]
          },
        ]
      }
      talent_ratings: {
        Row: {
          comment: string | null
          created_at: string
          id: string
          rater_id: string
          rating: number
          talent_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          comment?: string | null
          created_at?: string
          id?: string
          rater_id: string
          rating: number
          talent_id: string
          updated_at?: string
        }
        Update: {
          comment?: string | null
          created_at?: string
          id?: string
          rater_id?: string
          rating?: number
          talent_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "talent_ratings_rater_id_fkey"
            columns: ["rater_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "talent_ratings_rater_id_fkey"
            columns: ["rater_id"]
            isOneToOne: false
            referencedRelation: "profiles_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "talent_ratings_talent_id_fkey"
            columns: ["talent_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "talent_ratings_talent_id_fkey"
            columns: ["talent_id"]
            isOneToOne: false
            referencedRelation: "profiles_public"
            referencedColumns: ["id"]
          },
        ]
      }
      talent_request_applications: {
        Row: {
          applicant_id: string
          created_at: string
          id: string
          message: string | null
          request_id: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          applicant_id: string
          created_at?: string
          id?: string
          message?: string | null
          request_id: string
          status?: string
          updated_at?: string
        }
        Update: {
          applicant_id?: string
          created_at?: string
          id?: string
          message?: string | null
          request_id?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "talent_request_applications_request_id_fkey"
            columns: ["request_id"]
            isOneToOne: false
            referencedRelation: "talent_requests"
            referencedColumns: ["id"]
          },
        ]
      }
      talent_requests: {
        Row: {
          budget: string | null
          city: string | null
          community_id: string | null
          conditions: string | null
          contact: string | null
          country: string | null
          created_at: string
          deadline: string | null
          description: string
          domain: string | null
          id: string
          request_type: string
          status: string
          title: string
          updated_at: string
          user_id: string
          views_count: number
        }
        ComputedFields: never
        Insert: {
          budget?: string | null
          city?: string | null
          community_id?: string | null
          conditions?: string | null
          contact?: string | null
          country?: string | null
          created_at?: string
          deadline?: string | null
          description: string
          domain?: string | null
          id?: string
          request_type: string
          status?: string
          title: string
          updated_at?: string
          user_id: string
          views_count?: number
        }
        Update: {
          budget?: string | null
          city?: string | null
          community_id?: string | null
          conditions?: string | null
          contact?: string | null
          country?: string | null
          created_at?: string
          deadline?: string | null
          description?: string
          domain?: string | null
          id?: string
          request_type?: string
          status?: string
          title?: string
          updated_at?: string
          user_id?: string
          views_count?: number
        }
        Relationships: [
          {
            foreignKeyName: "talent_requests_community_id_fkey"
            columns: ["community_id"]
            isOneToOne: false
            referencedRelation: "communities"
            referencedColumns: ["id"]
          },
        ]
      }
      talent_resumes: {
        Row: {
          achievements: string[] | null
          category_id: string | null
          created_at: string
          description: string | null
          experience: string | null
          id: string
          is_primary: boolean | null
          is_public: boolean
          media_ids: string[] | null
          slug: string | null
          title: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          achievements?: string[] | null
          category_id?: string | null
          created_at?: string
          description?: string | null
          experience?: string | null
          id?: string
          is_primary?: boolean | null
          is_public?: boolean
          media_ids?: string[] | null
          slug?: string | null
          title: string
          updated_at?: string
          user_id: string
        }
        Update: {
          achievements?: string[] | null
          category_id?: string | null
          created_at?: string
          description?: string | null
          experience?: string | null
          id?: string
          is_primary?: boolean | null
          is_public?: boolean
          media_ids?: string[] | null
          slug?: string | null
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "talent_resumes_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
        ]
      }
      talent_social_links: {
        Row: {
          created_at: string
          id: string
          platform: string
          url: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          platform: string
          url: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          platform?: string
          url?: string
          user_id?: string
        }
        Relationships: []
      }
      talent_sport_profiles: {
        Row: {
          created_at: string
          data: NonNullable<Json>
          id: string
          is_public: boolean
          sport: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          data?: NonNullable<Json>
          id?: string
          is_public?: boolean
          sport: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          data?: NonNullable<Json>
          id?: string
          is_public?: boolean
          sport?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      talent_work_preferences: {
        Row: {
          available_from: string | null
          contract_types: string[]
          created_at: string
          desired_roles: string[]
          experience_years: number | null
          open_to_relocation: boolean
          preferred_locations: string[]
          salary_expectation: string | null
          share_availability: boolean
          share_languages: boolean
          share_skills: boolean
          updated_at: string
          user_id: string
          visible_since: string | null
          visible_to_employers: boolean
          work_modes: string[]
        }
        ComputedFields: never
        Insert: {
          available_from?: string | null
          contract_types?: string[]
          created_at?: string
          desired_roles?: string[]
          experience_years?: number | null
          open_to_relocation?: boolean
          preferred_locations?: string[]
          salary_expectation?: string | null
          share_availability?: boolean
          share_languages?: boolean
          share_skills?: boolean
          updated_at?: string
          user_id: string
          visible_since?: string | null
          visible_to_employers?: boolean
          work_modes?: string[]
        }
        Update: {
          available_from?: string | null
          contract_types?: string[]
          created_at?: string
          desired_roles?: string[]
          experience_years?: number | null
          open_to_relocation?: boolean
          preferred_locations?: string[]
          salary_expectation?: string | null
          share_availability?: boolean
          share_languages?: boolean
          share_skills?: boolean
          updated_at?: string
          user_id?: string
          visible_since?: string | null
          visible_to_employers?: boolean
          work_modes?: string[]
        }
        Relationships: [
          {
            foreignKeyName: "talent_work_preferences_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "talent_work_preferences_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles_public"
            referencedColumns: ["id"]
          },
        ]
      }
      user_badges: {
        Row: {
          badge_name: string
          badge_type: string
          description: string | null
          earned_at: string
          icon: string | null
          id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          badge_name: string
          badge_type: string
          description?: string | null
          earned_at?: string
          icon?: string | null
          id?: string
          user_id: string
        }
        Update: {
          badge_name?: string
          badge_type?: string
          description?: string | null
          earned_at?: string
          icon?: string | null
          id?: string
          user_id?: string
        }
        Relationships: []
      }
      user_categories: {
        Row: {
          category_name: string
          created_at: string
          id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          category_name: string
          created_at?: string
          id?: string
          user_id: string
        }
        Update: {
          category_name?: string
          created_at?: string
          id?: string
          user_id?: string
        }
        Relationships: []
      }
      user_interests: {
        Row: {
          created_at: string
          id: string
          interest_type: string
          interest_value: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          interest_type: string
          interest_value: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          interest_type?: string
          interest_value?: string
          user_id?: string
        }
        Relationships: []
      }
      user_levels: {
        Row: {
          card_background: string | null
          created_at: string
          id: string
          level: number
          updated_at: string
          user_id: string
          xp_total: number
          yat_coins: number
        }
        ComputedFields: never
        Insert: {
          card_background?: string | null
          created_at?: string
          id?: string
          level?: number
          updated_at?: string
          user_id: string
          xp_total?: number
          yat_coins?: number
        }
        Update: {
          card_background?: string | null
          created_at?: string
          id?: string
          level?: number
          updated_at?: string
          user_id?: string
          xp_total?: number
          yat_coins?: number
        }
        Relationships: []
      }
      user_pages: {
        Row: {
          category: string | null
          comments_count: number
          content: string | null
          created_at: string
          id: string
          is_public: boolean | null
          likes_count: number
          share_token: string | null
          title: string
          updated_at: string
          user_id: string
          visibility: string
        }
        ComputedFields: never
        Insert: {
          category?: string | null
          comments_count?: number
          content?: string | null
          created_at?: string
          id?: string
          is_public?: boolean | null
          likes_count?: number
          share_token?: string | null
          title: string
          updated_at?: string
          user_id: string
          visibility?: string
        }
        Update: {
          category?: string | null
          comments_count?: number
          content?: string | null
          created_at?: string
          id?: string
          is_public?: boolean | null
          likes_count?: number
          share_token?: string | null
          title?: string
          updated_at?: string
          user_id?: string
          visibility?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      user_skills: {
        Row: {
          created_at: string
          id: string
          level: string | null
          skill_id: string
          user_id: string
          years_experience: number | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          level?: string | null
          skill_id: string
          user_id: string
          years_experience?: number | null
        }
        Update: {
          created_at?: string
          id?: string
          level?: string | null
          skill_id?: string
          user_id?: string
          years_experience?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "user_skills_skill_id_fkey"
            columns: ["skill_id"]
            isOneToOne: false
            referencedRelation: "skills"
            referencedColumns: ["id"]
          },
        ]
      }
      user_yat_categories: {
        Row: {
          category_id: string
          created_at: string
          id: string
          subcategory_id: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          category_id: string
          created_at?: string
          id?: string
          subcategory_id?: string | null
          user_id: string
        }
        Update: {
          category_id?: string
          created_at?: string
          id?: string
          subcategory_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_yat_categories_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "yat_categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_yat_categories_subcategory_id_fkey"
            columns: ["subcategory_id"]
            isOneToOne: false
            referencedRelation: "yat_subcategories"
            referencedColumns: ["id"]
          },
        ]
      }
      verification_requests: {
        Row: {
          admin_notes: string | null
          badge_type: string
          created_at: string
          documents: NonNullable<Json>
          id: string
          notes: string | null
          official_links: string[] | null
          reviewed_at: string | null
          reviewed_by: string | null
          status: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          admin_notes?: string | null
          badge_type: string
          created_at?: string
          documents?: NonNullable<Json>
          id?: string
          notes?: string | null
          official_links?: string[] | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          admin_notes?: string | null
          badge_type?: string
          created_at?: string
          documents?: NonNullable<Json>
          id?: string
          notes?: string | null
          official_links?: string[] | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      work_contacts: {
        Row: {
          created_at: string
          employer_id: string
          id: string
          job_id: string | null
          kind: string
          message: string
          responded_at: string | null
          status: string
          talent_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          employer_id: string
          id?: string
          job_id?: string | null
          kind: string
          message?: string
          responded_at?: string | null
          status?: string
          talent_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          employer_id?: string
          id?: string
          job_id?: string | null
          kind?: string
          message?: string
          responded_at?: string | null
          status?: string
          talent_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "work_contacts_employer_id_fkey"
            columns: ["employer_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "work_contacts_employer_id_fkey"
            columns: ["employer_id"]
            isOneToOne: false
            referencedRelation: "profiles_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "work_contacts_job_id_fkey"
            columns: ["job_id"]
            isOneToOne: false
            referencedRelation: "job_postings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "work_contacts_talent_id_fkey"
            columns: ["talent_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "work_contacts_talent_id_fkey"
            columns: ["talent_id"]
            isOneToOne: false
            referencedRelation: "profiles_public"
            referencedColumns: ["id"]
          },
        ]
      }
      yat_categories: {
        Row: {
          color: string | null
          created_at: string
          icon: string | null
          id: string
          name_en: string
          name_fr: string
          name_ru: string
          slug: string
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          color?: string | null
          created_at?: string
          icon?: string | null
          id?: string
          name_en: string
          name_fr: string
          name_ru: string
          slug: string
          sort_order?: number
        }
        Update: {
          color?: string | null
          created_at?: string
          icon?: string | null
          id?: string
          name_en?: string
          name_fr?: string
          name_ru?: string
          slug?: string
          sort_order?: number
        }
        Relationships: []
      }
      yat_subcategories: {
        Row: {
          category_id: string
          created_at: string
          id: string
          name_en: string
          name_fr: string
          name_ru: string
          slug: string
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          category_id: string
          created_at?: string
          id?: string
          name_en: string
          name_fr: string
          name_ru: string
          slug: string
          sort_order?: number
        }
        Update: {
          category_id?: string
          created_at?: string
          id?: string
          name_en?: string
          name_fr?: string
          name_ru?: string
          slug?: string
          sort_order?: number
        }
        Relationships: [
          {
            foreignKeyName: "yat_subcategories_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "yat_categories"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      agent_profiles_public: {
        Row: {
          agency_name: string | null
          avatar_url: string | null
          bio: string | null
          category: string | null
          clients_represented: number | null
          commission_rate: number | null
          created_at: string | null
          deals_completed: number | null
          email: string | null
          id: string | null
          license_number: string | null
          location: string | null
          phone: string | null
          services: string[] | null
          specialization: string[] | null
          updated_at: string | null
          user_id: string | null
          verified: boolean | null
          website: string | null
        }
        ComputedFields: never
        Insert: {
          agency_name?: string | null
          avatar_url?: string | null
          bio?: string | null
          category?: string | null
          clients_represented?: number | null
          commission_rate?: number | null
          created_at?: string | null
          deals_completed?: number | null
          email?: string | null
          id?: string | null
          license_number?: never
          location?: string | null
          phone?: string | null
          services?: string[] | null
          specialization?: string[] | null
          updated_at?: string | null
          user_id?: string | null
          verified?: boolean | null
          website?: string | null
        }
        Update: {
          agency_name?: string | null
          avatar_url?: string | null
          bio?: string | null
          category?: string | null
          clients_represented?: number | null
          commission_rate?: number | null
          created_at?: string | null
          deals_completed?: number | null
          email?: string | null
          id?: string | null
          license_number?: never
          location?: string | null
          phone?: string | null
          services?: string[] | null
          specialization?: string[] | null
          updated_at?: string | null
          user_id?: string | null
          verified?: boolean | null
          website?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "agent_profiles_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "agent_profiles_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles_public"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles_public: {
        Row: {
          avatar_url: string | null
          bio: string | null
          birthday: string | null
          category_id: string | null
          city: string | null
          country: string | null
          cover_photo_url: string | null
          created_at: string | null
          email: string | null
          id: string | null
          location: string | null
          name: string | null
          phone: string | null
          platform_rating: number | null
          rating_count: number | null
          sport_type: string | null
          updated_at: string | null
          user_type: string | null
          website: string | null
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          bio?: string | null
          birthday?: string | null
          category_id?: string | null
          city?: string | null
          country?: string | null
          cover_photo_url?: string | null
          created_at?: string | null
          email?: never
          id?: string | null
          location?: string | null
          name?: string | null
          phone?: never
          platform_rating?: number | null
          rating_count?: number | null
          sport_type?: string | null
          updated_at?: string | null
          user_type?: string | null
          website?: string | null
        }
        Update: {
          avatar_url?: string | null
          bio?: string | null
          birthday?: string | null
          category_id?: string | null
          city?: string | null
          country?: string | null
          cover_photo_url?: string | null
          created_at?: string | null
          email?: never
          id?: string | null
          location?: string | null
          name?: string | null
          phone?: never
          platform_rating?: number | null
          rating_count?: number | null
          sport_type?: string | null
          updated_at?: string | null
          user_type?: string | null
          website?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "profiles_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Functions: {
      actor_name: { Args: { _id: string }; Returns: string }
      can_manage_content: { Args: Record<PropertyKey, never>; Returns: boolean }
      community_role: { Args: { _community: string }; Returns: string }
      community_visible: { Args: { _community: string }; Returns: boolean }
      contest_cv_verification: {
        Args: { _id: string; _note: string }
        Returns: undefined
      }
      create_conversation_with_participant: {
        Args: { _other_user_id: string }
        Returns: string
      }
      create_group_conversation: {
        Args: { _name: string; _user_ids: string[] }
        Returns: string
      }
      cv_item_summary: {
        Args: { _id: string; _type: string }
        Returns: {
          org: string
          owner: string
          period: string
          title: string
          visibility: string
        }[]
      }
      cv_item_visibility: {
        Args: { _id: string; _type: string }
        Returns: string
      }
      cv_verification_queue: {
        Args: { _scope: string }
        Returns: {
          contest_note: string
          contested_at: string
          created_at: string
          decided_at: string
          decided_role: string
          id: string
          item_id: string
          item_type: string
          organization_name: string
          organization_user_id: string
          period: string
          reason: string
          status: string
          talent_id: string
          talent_name: string
          title: string
        }[]
      }
      decide_cv_verification: {
        Args: { _approve: boolean; _id: string; _reason: string }
        Returns: undefined
      }
      employer_talent_search: {
        Args: {
          _availability?: string
          _contract_type?: string
          _country?: string
          _limit?: number
          _offset?: number
          _q?: string
          _skills?: string[]
          _work_mode?: string
        }
        Returns: {
          availability: string
          available_from: string
          avatar_url: string
          city: string
          contract_types: string[]
          country: string
          desired_roles: string[]
          experience_count: number
          experience_years: number
          id: string
          languages: string[]
          matched_skills: number
          name: string
          professional_title: string
          skills: string[]
          total_count: number
          verified_count: number
          work_modes: string[]
        }[]
      }
      find_profile_by_email: {
        Args: { _email: string }
        Returns: {
          avatar_url: string
          id: string
          name: string
          user_type: string
        }[]
      }
      get_profiles_contact: {
        Args: { _ids: string[] }
        Returns: {
          email: string
          id: string
          phone: string
        }[]
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      increment_ad_click: { Args: { _ad_id: string }; Returns: undefined }
      increment_ad_view: { Args: { _ad_id: string }; Returns: undefined }
      is_conversation_member: {
        Args: { _conversation_id: string; _user_id: string }
        Returns: boolean
      }
      is_employer: { Args: Record<PropertyKey, never>; Returns: boolean }
      is_super_admin: { Args: Record<PropertyKey, never>; Returns: boolean }
      is_verified_org: { Args: { _id: string }; Returns: boolean }
      media_audience: {
        Args: { _owner: string; _visibility: string }
        Returns: boolean
      }
      media_interaction_counts: { Args: { _id: string }; Returns: Json }
      media_readable: { Args: { _id: string }; Returns: boolean }
      password_change_required: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      push_notification: {
        Args: {
          _actor: string
          _link: string
          _message: string
          _title: string
          _type: string
          _user: string
        }
        Returns: undefined
      }
      request_cv_verification: {
        Args: {
          _item_id: string
          _item_type: string
          _org_name: string
          _org_user_id: string
        }
        Returns: string
      }
      respond_work_contact: {
        Args: { _id: string; _status: string }
        Returns: undefined
      }
      set_job_application_status: {
        Args: { _id: string; _status: string }
        Returns: undefined
      }
      sync_linked_account: { Args: { _link_id: string }; Returns: undefined }
      user_community_ids: {
        Args: Record<PropertyKey, never>
        Returns: string[]
      }
    }
    Enums: {
      app_role: "admin" | "moderator" | "user" | "super_admin"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["admin", "moderator", "user", "super_admin"],
    },
  },
} as const
