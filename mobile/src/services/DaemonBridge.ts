import { NativeModules, Platform } from 'react-native';

const { VextroDaemon } = NativeModules;

export interface UserSettings {
  themeMode: string;
}

export interface NodeInfo {
  device_id: string;
  device_type: string;
  status: string;
  port: string;
  ip: string;
  last_seen: number;
}

export interface SavedDeviceInfo {
  device_id: string;
  device_type: string;
}

export interface ChatMessage {
  timestamp: string;
  senderId: string;
  content: string;
}

export interface SystemStatus {
  state: string;
  id: string;
  type: string;
}

class DaemonBridgeService {
  async init(appDataPath: string): Promise<void> {
    if (Platform.OS !== 'android') return;
    try {
      await VextroDaemon.init(appDataPath);
      console.log("[DaemonBridge] VEXTRO Daemon initialized successfully.");
    } catch (e) {
      console.error("[DaemonBridge] Initialization failed:", e);
      throw e;
    }
  }

  async getStatus(): Promise<SystemStatus> {
    const statusStr = await VextroDaemon.getStatus();
    return JSON.parse(statusStr);
  }

  async setIdentity(name: string, deviceType: string): Promise<string> {
    return await VextroDaemon.setIdentity(name, deviceType);
  }

  async getNodes(): Promise<NodeInfo[]> {
    const nodesStr = await VextroDaemon.getNodes();
    const parsed = JSON.parse(nodesStr);
    return Array.isArray(parsed) ? parsed : [];
  }

  async getChat(): Promise<ChatMessage[]> {
    const chatStr = await VextroDaemon.getChat();
    return JSON.parse(chatStr);
  }

  async sendMessage(msg: string): Promise<string> {
    return await VextroDaemon.sendMessage(msg);
  }

  async sendFile(targetId: string, filePath: string): Promise<string> {
    return await VextroDaemon.sendFile(targetId, filePath);
  }

  async getTheme(): Promise<UserSettings> {
    const themeStr = await VextroDaemon.getTheme();
    return JSON.parse(themeStr);
  }

  async setTheme(mode: string): Promise<string> {
    return await VextroDaemon.setTheme(mode);
  }

  async saveDevice(id: string, devType: string): Promise<string> {
    return await VextroDaemon.saveDevice(id, devType);
  }

  async getSavedDevices(): Promise<SavedDeviceInfo[]> {
    const savedStr = await VextroDaemon.getSavedDevices();
    const parsed = JSON.parse(savedStr);
    return Array.isArray(parsed) ? parsed : [];
  }
}

export const DaemonBridge = new DaemonBridgeService();
