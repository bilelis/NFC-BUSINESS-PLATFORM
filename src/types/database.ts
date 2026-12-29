export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type UserRole = "super_admin" | "user";

export type LinkType =
  | "whatsapp"
  | "google_reviews"
  | "instagram"
  | "facebook"
  | "tiktok"
  | "website"
  | "linkedin"
  | "youtube"
  | "google_maps"
  | "custom";

export type EventType = "page_view" | "qr_scan" | "nfc_tap" | "link_click";

export type TemplateType =
  | "minimal"
  | "modern"
  | "luxury"
  | "restaurant"
  | "retail"
  | "professional";

export type ButtonStyle = "rounded" | "pill" | "sharp" | "glass" | "outline";

export type FontFamily =
  | "inter"
  | "plus-jakarta"
  | "playfair"
  | "space-grotesk";

export type NfcStatus = "ready" | "programmed" | "active" | "disabled";

export type ContactMessageStatus = "new" | "read" | "archived";

export type SlugStatus = "active" | "inactive" | "not_found";

export type GalleryImage = {
  url: string;
  caption?: string;
};

export type PageConfig = {
  tagline?: string;
  badge_text?: string;
  opening_hours?: string;
  show_logo?: boolean;
  show_cover?: boolean;
  show_description?: boolean;
  show_location?: boolean;
  show_gallery?: boolean;
  show_contact_bar?: boolean;
  show_save_contact?: boolean;
  show_qr_share?: boolean;
  show_powered_by?: boolean;
  cover_overlay_opacity?: number;
  background_overlay_opacity?: number;
  layout_density?: "compact" | "comfortable" | "spacious";
  accent_gradient?: boolean;
  cta_label?: string;
  cta_url?: string;
  highlights?: string[];
  [key: string]: Json | undefined;
};

export type PricingPlan = {
  id: string;
  name: string;
  tagline?: string;
  price: number | null;
  price_label: string;
  currency?: string;
  billing_period?: string;
  description?: string;
  features: string[];
  highlighted?: boolean;
  cta_label?: string;
};

export type Profile = {
  id: string;
  email: string | null;
  role: UserRole;
  created_at: string;
};

export type Business = {
  id: string;
  business_name: string;
  slug: string;
  category: string;
  description: string | null;
  email: string | null;
  phone: string | null;
  whatsapp: string | null;
  address: string | null;
  city: string | null;
  country: string | null;
  logo_url: string | null;
  cover_image_url: string | null;
  background_image_url: string | null;
  gallery_images: GalleryImage[];
  background_color: string;
  primary_color: string;
  secondary_color: string;
  text_color: string;
  button_style: ButtonStyle;
  font_family: FontFamily;
  template: TemplateType;
  page_config: PageConfig;
  is_active: boolean;
  created_at: string;
  updated_at: string;
};

export type BusinessLink = {
  id: string;
  business_id: string;
  link_type: LinkType;
  label: string;
  url: string;
  display_order: number;
  is_enabled: boolean;
  created_at: string;
};

export type BusinessCard = {
  id: string;
  business_id: string;
  card_code: string;
  public_url: string;
  qr_code_url: string | null;
  nfc_status: NfcStatus;
  created_at: string;
};

export type PageEvent = {
  id: string;
  business_id: string;
  event_type: EventType;
  link_type: LinkType | string | null;
  created_at: string;
};

export type SiteSettings = {
  id: number;
  brand_name: string;
  contact_email: string | null;
  contact_whatsapp: string | null;
  pricing_plans: PricingPlan[];
  updated_at: string;
};

export type ContactMessage = {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  business_type: string | null;
  message: string;
  status: ContactMessageStatus;
  created_at: string;
};

export type Database = {
  __InternalSupabase: {
    PostgrestVersion: "12";
  };
  public: {
    Tables: {
      profiles: {
        Row: Profile;
        Insert: {
          id: string;
          email?: string | null;
          role?: UserRole;
          created_at?: string;
        };
        Update: {
          id?: string;
          email?: string | null;
          role?: UserRole;
          created_at?: string;
        };
        Relationships: [];
      };
      businesses: {
        Row: Business;
        Insert: {
          id?: string;
          business_name: string;
          slug: string;
          category: string;
          description?: string | null;
          email?: string | null;
          phone?: string | null;
          whatsapp?: string | null;
          address?: string | null;
          city?: string | null;
          country?: string | null;
          logo_url?: string | null;
          cover_image_url?: string | null;
          background_image_url?: string | null;
          gallery_images?: GalleryImage[];
          background_color?: string;
          primary_color?: string;
          secondary_color?: string;
          text_color?: string;
          button_style?: ButtonStyle;
          font_family?: FontFamily;
          template?: TemplateType;
          page_config?: PageConfig;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          business_name?: string;
          slug?: string;
          category?: string;
          description?: string | null;
          email?: string | null;
          phone?: string | null;
          whatsapp?: string | null;
          address?: string | null;
          city?: string | null;
          country?: string | null;
          logo_url?: string | null;
          cover_image_url?: string | null;
          background_image_url?: string | null;
          gallery_images?: GalleryImage[];
          background_color?: string;
          primary_color?: string;
          secondary_color?: string;
          text_color?: string;
          button_style?: ButtonStyle;
          font_family?: FontFamily;
          template?: TemplateType;
          page_config?: PageConfig;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      business_links: {
        Row: BusinessLink;
        Insert: {
          id?: string;
          business_id: string;
          link_type: LinkType;
          label: string;
          url: string;
          display_order?: number;
          is_enabled?: boolean;
          created_at?: string;
        };
        Update: {
          id?: string;
          business_id?: string;
          link_type?: LinkType;
          label?: string;
          url?: string;
          display_order?: number;
          is_enabled?: boolean;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "business_links_business_id_fkey";
            columns: ["business_id"];
            isOneToOne: false;
            referencedRelation: "businesses";
            referencedColumns: ["id"];
          },
        ];
      };
      business_cards: {
        Row: BusinessCard;
        Insert: {
          id?: string;
          business_id: string;
          card_code: string;
          public_url: string;
          qr_code_url?: string | null;
          nfc_status?: NfcStatus;
          created_at?: string;
        };
        Update: {
          id?: string;
          business_id?: string;
          card_code?: string;
          public_url?: string;
          qr_code_url?: string | null;
          nfc_status?: NfcStatus;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "business_cards_business_id_fkey";
            columns: ["business_id"];
            isOneToOne: true;
            referencedRelation: "businesses";
            referencedColumns: ["id"];
          },
        ];
      };
      page_events: {
        Row: PageEvent;
        Insert: {
          id?: string;
          business_id: string;
          event_type: EventType;
          link_type?: LinkType | string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          business_id?: string;
          event_type?: EventType;
          link_type?: LinkType | string | null;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "page_events_business_id_fkey";
            columns: ["business_id"];
            isOneToOne: false;
            referencedRelation: "businesses";
            referencedColumns: ["id"];
          },
        ];
      };
      site_settings: {
        Row: SiteSettings;
        Insert: {
          id?: number;
          brand_name?: string;
          contact_email?: string | null;
          contact_whatsapp?: string | null;
          pricing_plans?: PricingPlan[];
          updated_at?: string;
        };
        Update: {
          id?: number;
          brand_name?: string;
          contact_email?: string | null;
          contact_whatsapp?: string | null;
          pricing_plans?: PricingPlan[];
          updated_at?: string;
        };
        Relationships: [];
      };
      contact_messages: {
        Row: ContactMessage;
        Insert: {
          id?: string;
          name: string;
          email: string;
          phone?: string | null;
          business_type?: string | null;
          message: string;
          status?: ContactMessageStatus;
          created_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          email?: string;
          phone?: string | null;
          business_type?: string | null;
          message?: string;
          status?: ContactMessageStatus;
          created_at?: string;
        };
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: {
      get_business_slug_status: {
        Args: { p_slug: string };
        Returns: SlugStatus;
      };
    };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
}
