/// <reference types="@cloudflare/workers-types" />
import type { Locale } from '#lib/i18n';

declare global {
  namespace App {
    interface Locals {
      locale: Locale;
    }
  }

  namespace Cloudflare {
    interface Env {
      DB: D1Database;
    }
  }
}
