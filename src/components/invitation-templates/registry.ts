"use client";

import type { ComponentType } from "react";
import type { InvitationTemplateStyle } from "@/lib/invitation-types";
import type { InviteTemplateProps } from "./shared/useInviteActions";
import { ZardoziCurtainTemplate } from "./zardozi-curtain/ZardoziCurtainTemplate";
import { WaxEnvelopeTemplate } from "./wax-envelope/WaxEnvelopeTemplate";
import { JharokhaPalaceTemplate } from "./jharokha-palace/JharokhaPalaceTemplate";
import { ShahiDarbarTemplate } from "./shahi-darbar/ShahiDarbarTemplate";
import { RoyalScrollInviteClient } from "@/components/RoyalScrollInviteClient";

export interface TemplateCatalogEntry {
  id: InvitationTemplateStyle;
  name: string;
  badge: string;
  tagline: string;
  defaultTheme:
    | "lavender-peacock"
    | "parchment-botanical"
    | "royal-crimson"
    | "banarasi-ivory"
    | "obsidian-gold";
}

export const INVITATION_TEMPLATE_CATALOG: TemplateCatalogEntry[] = [
  {
    id: "zardozi-curtain",
    name: "Zardozi Silk Curtain & Veil",
    badge: "Viral #1",
    tagline: "Bow corset curtain, sheer veil lift, double doors & hoop calendar",
    defaultTheme: "lavender-peacock",
  },
  {
    id: "royal-scroll",
    name: "Mughal Botanical Scroll Story",
    badge: "Viral #2",
    tagline: "Unrolling wooden scroll, dress code swatches, pre-wedding & guest album",
    defaultTheme: "parchment-botanical",
  },
  {
    id: "wax-envelope",
    name: "Royal Wax-Seal Envelope",
    badge: "3D Envelope",
    tagline: "Tap wax seal -> 3D flap opens -> card slides out + tabbed schedule",
    defaultTheme: "royal-crimson",
  },
  {
    id: "jharokha-palace",
    name: "Rajasthani Jharokha Gates",
    badge: "3D Palace",
    tagline: "3D carved palace double gates swing open -> heritage timeline",
    defaultTheme: "banarasi-ivory",
  },
  {
    id: "shahi-darbar",
    name: "Shahi Darbar Velvet Gold",
    badge: "24K Luxury",
    tagline: "Dark royal velvet, 24K gold foil shimmer, diya glow & numbered events",
    defaultTheme: "obsidian-gold",
  },
];

export function resolveInviteTemplate(
  style?: InvitationTemplateStyle
): ComponentType<InviteTemplateProps> {
  switch (style) {
    case "royal-scroll":
    case "royal-scroll-story":
      return RoyalScrollInviteClient;
    case "wax-envelope":
      return WaxEnvelopeTemplate;
    case "jharokha-palace":
      return JharokhaPalaceTemplate;
    case "shahi-darbar":
      return ShahiDarbarTemplate;
    case "zardozi-curtain":
    case "royal-silk-curtain":
    default:
      return ZardoziCurtainTemplate;
  }
}