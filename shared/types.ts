export type Role = 'host' | 'member' | 'viewer';

export interface User {
  id: string;
  nickname: string;
  role: Role;
  micOn: boolean;
}

export interface Room {
  id: string;
  hostId: string;
  locked: boolean;
  createdAt: number;
}

export interface WhiteboardEvent {
  type: 'path:created' | 'object:added' | 'object:modified' | 'object:removed';
  data: any;
  userId: string;
}

export interface ServerToClientEvents {
  'room:created': (data: { roomId: string }) => void;
  'room:joined': (data: { roomId: string; users: User[]; role: Role }) => void;
  'room:user-joined': (data: { user: User }) => void;
  'room:user-left': (data: { userId: string }) => void;
  'room:kicked': (data: { reason?: string }) => void;
  'room:host-transferred': (data: { newHostId: string }) => void;
  'room:locked': (data: { locked: boolean }) => void;
  'room:role-changed': (data: { userId: string; role: Role }) => void;
  'room:error': (data: { message: string }) => void;
  'whiteboard:draw': (data: WhiteboardEvent) => void;
  'whiteboard:clear': (data: { clearedBy: string }) => void;
  'whiteboard:state': (data: { canvasJSON: string }) => void;
  'whiteboard:request-state': (data: { requesterId: string }) => void;
  'webrtc:signal': (data: { from: string; signal: any }) => void;
}

export interface ClientToServerEvents {
  'room:create': (data: { nickname: string }) => void;
  'room:join': (data: { roomId: string; nickname: string; role: Role }) => void;
  'room:leave': () => void;
  'room:kick': (data: { userId: string }) => void;
  'room:transfer-host': (data: { userId: string }) => void;
  'room:toggle-lock': () => void;
  'room:change-role': (data: { userId: string; role: Role }) => void;
  'whiteboard:draw': (data: WhiteboardEvent) => void;
  'whiteboard:clear': () => void;
  'whiteboard:request-state': () => void;
  'whiteboard:send-state': (data: { requesterId: string; canvasJSON: string }) => void;
  'webrtc:signal': (data: { to: string; signal: any }) => void;
}
