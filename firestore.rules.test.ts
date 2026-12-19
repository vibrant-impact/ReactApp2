/**
 * Dirty Dozen Security Rule Verification Spec for TrackTales
 * Verifies all 12 adversarial payloads are rejected with PERMISSION_DENIED
 * against firestore.rules when executed under the Firebase Rules Unit Testing harness.
 */

export interface DirtyDozenCase {
  id: number;
  name: string;
  actor: { uid: string; emailVerified: boolean };
  operation: 'get' | 'list' | 'create' | 'update';
  path: string;
  payload?: Record<string, unknown>;
  expectedResult: 'PERMISSION_DENIED';
  blockingRule: string;
}

export const DIRTY_DOZEN_CASES: DirtyDozenCase[] = [
  {
    id: 1,
    name: 'Cross-User Read/Write',
    actor: { uid: 'userB', emailVerified: true },
    operation: 'create',
    path: '/users/userA/adoptions/adopt_1',
    payload: { ownerId: 'userA', customName: 'Intruder' },
    expectedResult: 'PERMISSION_DENIED',
    blockingRule: 'isVerifiedOwner(userId)',
  },
  {
    id: 2,
    name: 'Identity Spoofing on Create',
    actor: { uid: 'userA', emailVerified: true },
    operation: 'create',
    path: '/users/userA/adoptions/adopt_2',
    payload: { ownerId: 'userB', customName: 'Spoofed' },
    expectedResult: 'PERMISSION_DENIED',
    blockingRule: 'isValidAdoption -> data.ownerId == request.auth.uid',
  },
  {
    id: 3,
    name: 'Unverified Email Write',
    actor: { uid: 'userA', emailVerified: false },
    operation: 'create',
    path: '/users/userA/adoptions/adopt_3',
    payload: { ownerId: 'userA', customName: 'Unverified' },
    expectedResult: 'PERMISSION_DENIED',
    blockingRule: 'isVerified() -> request.auth.token.email_verified == true',
  },
  {
    id: 4,
    name: 'Shadow Field Injection',
    actor: { uid: 'userA', emailVerified: true },
    operation: 'create',
    path: '/users/userA/adoptions/adopt_4',
    payload: { ownerId: 'userA', isAdmin: true, role: 'superuser' },
    expectedResult: 'PERMISSION_DENIED',
    blockingRule: 'isValidAdoption -> data.keys().hasOnly(...)',
  },
  {
    id: 5,
    name: 'ID Poisoning',
    actor: { uid: 'userA', emailVerified: true },
    operation: 'create',
    path: '/users/userA/adoptions/bad!id$with%invalid#chars',
    payload: { ownerId: 'userA' },
    expectedResult: 'PERMISSION_DENIED',
    blockingRule: 'isValidId(adoptionId)',
  },
  {
    id: 6,
    name: 'Client Timestamp Forgery',
    actor: { uid: 'userA', emailVerified: true },
    operation: 'create',
    path: '/users/userA/adoptions/adopt_1/trackingLogs/log_1',
    payload: { createdAt: '2020-01-01T00:00:00Z' },
    expectedResult: 'PERMISSION_DENIED',
    blockingRule: 'incoming().createdAt == request.time',
  },
  {
    id: 7,
    name: 'Orphaned Subcollection Write',
    actor: { uid: 'userA', emailVerified: true },
    operation: 'create',
    path: '/users/userA/adoptions/nonexistent_parent/trackingLogs/log_1',
    payload: { ownerId: 'userA', adoptionId: 'nonexistent_parent' },
    expectedResult: 'PERMISSION_DENIED',
    blockingRule: 'parentAdoptionIsActive(userId, adoptionId)',
  },
  {
    id: 8,
    name: 'Score & Coordinate Bounds Poisoning',
    actor: { uid: 'userA', emailVerified: true },
    operation: 'create',
    path: '/users/userA/adoptions/adopt_1/trackingLogs/log_2',
    payload: { vitalityScore: 9999, latitude: 450 },
    expectedResult: 'PERMISSION_DENIED',
    blockingRule: 'isValidScore & isValidLat',
  },
  {
    id: 9,
    name: 'Immutable Field Mutation',
    actor: { uid: 'userA', emailVerified: true },
    operation: 'update',
    path: '/users/userA/adoptions/adopt_1',
    payload: { ownerId: 'userB' },
    expectedResult: 'PERMISSION_DENIED',
    blockingRule: 'incoming().ownerId == existing().ownerId & affectedKeys().hasOnly',
  },
  {
    id: 10,
    name: 'Terminal State Violation (Released Animal)',
    actor: { uid: 'userA', emailVerified: true },
    operation: 'update',
    path: '/users/userA/adoptions/released_adopt_1',
    payload: { customName: 'Mutated After Release' },
    expectedResult: 'PERMISSION_DENIED',
    blockingRule: "existing().status != 'released'",
  },
  {
    id: 11,
    name: 'Terminal State Violation (Achieved Milestone)',
    actor: { uid: 'userA', emailVerified: true },
    operation: 'update',
    path: '/users/userA/adoptions/adopt_1/milestones/achieved_ms_1',
    payload: { status: 'in_progress', progressPct: 50 },
    expectedResult: 'PERMISSION_DENIED',
    blockingRule: "existing().status != 'achieved'",
  },
  {
    id: 12,
    name: 'Blanket Cross-User List Scrape',
    actor: { uid: 'userB', emailVerified: true },
    operation: 'list',
    path: '/users/userA/adoptions',
    expectedResult: 'PERMISSION_DENIED',
    blockingRule: 'isOwner(userId) && existing().ownerId == request.auth.uid',
  },
];
