import dotenv from 'dotenv';

// Shell variables take precedence, then machine-specific overrides, then public demo defaults.
dotenv.config({ path: ['.env.local', '.env'] });
