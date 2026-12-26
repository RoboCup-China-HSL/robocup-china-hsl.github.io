declare namespace Cloudflare {
  interface Env {
    DB?: D1Database;
    BUCKET?: R2Bucket;
    HSL_REVIEWER_EMAIL?: string;
  }
}
