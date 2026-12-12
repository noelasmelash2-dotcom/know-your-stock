/// <reference types="node" />
// Vercel entry point: serves the exported Expo site and its API routes.
import path from 'node:path';
import { createRequestHandler } from 'expo-server/adapter/vercel';

export default createRequestHandler({
  build: path.join(process.cwd(), 'dist/server'),
});
