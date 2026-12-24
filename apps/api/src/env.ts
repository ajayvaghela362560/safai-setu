import type { Role } from '@safai/shared/domain/task-machine';

export type Bindings = {
  DB_CENTRAL: D1Database;
  DB_Z01: D1Database;
  MEDIA: R2Bucket;
  ASSETS: Fetcher;
  AI?: Ai;
  AI_MODE: 'mock' | 'live';
  AI_TEXT_MODEL: string;
  DEMO_MODE: '0' | '1';
};

export type Scope = { role: Role; scopeType: 'beat' | 'ward' | 'zone' | 'city'; scopeId: string };

export type SessionUser = {
  id: string;
  name: string;
  nameEn: string;
  employeeNo: string;
  designation: string;
  zoneId: string;
  lang: string;
  roles: Role[];
  scopes: Scope[];
  wardIds: string[];
  beatIds: string[];
};

export type Vars = { requestId: string; user: SessionUser | null; zone: D1Database };
export type AppEnv = { Bindings: Bindings; Variables: Vars };
