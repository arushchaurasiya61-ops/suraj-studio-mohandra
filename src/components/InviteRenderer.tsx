"use client";

import { resolveInviteTemplate } from "@/components/invitation-templates/registry";
import type { InviteTemplateProps } from "@/components/invitation-templates/shared/useInviteActions";

export function InviteRenderer(props: InviteTemplateProps) {
  const TemplateComponent = resolveInviteTemplate(props.invitation.templateStyle);
  return <TemplateComponent {...props} />;
}