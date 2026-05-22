import { useState, useEffect, useRef } from 'react';
import { GetChatHistory, SendChatMessage, GetSystemStatus, GetActiveNodes, SelectAndSendFile, SetIdentity, SaveDevice, GetSavedDevices, GetThemeSettings, SaveThemeSettings } from '../wailsjs/go/main/App';
import { Monitor, Laptop, Smartphone, Tablet, Settings, Star, AlertCircle, Apple, Paperclip, X } from 'lucide-react';

interface ChatMessage { timestamp: string; senderId: string; content: string; }
interface NodeInfo { device_id: string; device_type: string; status: string; ip: string; }
interface SavedDeviceInfo { device_id: string; device_type: string; }

const DeviceIcon = ({ type, size = 16, color = "#fff" }: { type: string, size?: number, color?: string }) => {
    if (type.includes('apple')) {
        if (type.includes('pc')) return <Monitor size={size} color={color} />;
        if (type.includes('laptop')) return <Laptop size={size} color={color} />;
        if (type.includes('phone')) return <Smartphone size={size} color={color} />;
        if (type.includes('tablet')) return <Tablet size={size} color={color} />;
        return <Apple size={size} color={color} />;
    }
    if (type.includes('phone')) return <Smartphone size={size} color={color} />;
    if (type.includes('tablet')) return <Tablet size={size} color={color} />;
    if (type.includes('laptop')) return <Laptop size={size} color={color} />;
    return <Monitor size={size} color={color} />;
};

const DEVICE_TYPES = [
    { value: 'pc-windows', label: 'PC (Windows)' },
    { value: 'pc-apple', label: 'Mac (Apple)' },
    { value: 'laptop-windows', label: 'Laptop (Windows)' },
    { value: 'laptop-apple', label: 'MacBook (Apple)' },
    { value: 'phone-android', label: 'Telefon (Android)' },
    { value: 'phone-apple', label: 'iPhone (Apple)' },
    { value: 'tablet-android', label: 'Tablet (Android)' },
    { value: 'tablet-apple', label: 'iPad (Apple)' }
];

function App() {
    const [systemState, setSystemState] = useState<string>("LOADING");
    const [localId, setLocalId] = useState<string>("");
    const [localType, setLocalType] = useState<string>("");
    const [messages, setMessages] = useState<ChatMessage[]>([]);
    const [nodes, setNodes] = useState<NodeInfo[]>([]);
    const [savedDevices, setSavedDevices] = useState<SavedDeviceInfo[]>([]);
    const [input, setInput] = useState("");
    const chatEndRef = useRef<HTMLDivElement>(null);

    const [showSettings, setShowSettings] = useState(false);
    const [showFileModal, setShowFileModal] = useState(false);
    const [setupName, setSetupName] = useState("");
    const [setupType, setSetupType] = useState("pc-windows");

    const [downloadPath, setDownloadPath] = useState("vextro_downloads");
    const [autoAccept, setAutoAccept] = useState(false);
    const [muteNotifications, setMuteNotifications] = useState(false);
    const [rgbMode, setRgbMode] = useState(true);
    const [themeMode, setThemeMode] = useState("static-minimal");

    const fetchData = async () => {
        try {
            const statusStr = await GetSystemStatus();
            if (statusStr.startsWith("{")) {
                const status = JSON.parse(statusStr);
                setSystemState(status.state);
                setLocalId(status.id);
                setLocalType(status.type);
                if (status.state === "SETUP_REQUIRED" && !showSettings && systemState === "LOADING") {
                    setShowSettings(true);
                }
            } else {
                setSystemState(statusStr); // Fallback
            }

            if (systemState === "READY") {
                const chat = await GetChatHistory();
                if (chat && chat !== "[]" && chat !== "ERROR") setMessages(JSON.parse(chat));

                const activeNodesStr = await GetActiveNodes();
                if (activeNodesStr && activeNodesStr !== "{}") {
                    const parsedNodes = JSON.parse(activeNodesStr);
                    setNodes(Array.isArray(parsedNodes) ? parsedNodes : []);
                }

                const savedStr = await GetSavedDevices();
                if (savedStr && savedStr !== "[]") setSavedDevices(JSON.parse(savedStr));
            }
        } catch (e) {
            console.error("IPC Sync Error", e);
        }
    };

    useEffect(() => {
        fetchData();
        const interval = setInterval(fetchData, 1500);
        return () => clearInterval(interval);
    }, [systemState, showSettings]);

    useEffect(() => {
        chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }, [messages]);

    useEffect(() => {
        const loadTheme = async () => {
            try {
                const themeStr = await GetThemeSettings();
                if (themeStr.startsWith("{")) {
                    const themeData = JSON.parse(themeStr);
                    setThemeMode(themeData.themeMode || "static-minimal");
                }
            } catch (e) {
                console.error("Theme load error", e);
            }
        };
        loadTheme();
    }, []);

    const handleSendMsg = async () => {
        if (!input.trim() || systemState !== "READY") return;
        await SendChatMessage(input);
        setInput("");
        fetchData();
    };

    const handleSendFile = async (targetId: string) => {
        const result = await SelectAndSendFile(targetId);
        if (result === "TRANSFER_STARTED") {
            alert(`Zlecono wysłanie pliku do: ${targetId}`);
        } else if (result !== "CANCELLED") {
            alert(`Błąd transferu: ${result}`);
        }
    };

    const handleSaveDevice = async (id: string, type: string) => {
        const res = await SaveDevice(id, type);
        if (res === "OK") {
            fetchData();
        } else {
            alert(`Błąd zapisu: ${res}`);
        }
    };

    const handleSetupSubmit = async () => {
        if (!setupName.trim()) {
            alert("Podaj nazwę urządzenia.");
            return;
        }
        const res = await SetIdentity(setupName.trim(), setupType);
        if (res === "OK") {
            setShowSettings(false);
            fetchData();
        } else {
            alert(`Błąd konfiguracji: ${res}`);
        }
    };

    const handleThemeModeChange = async (mode: string) => {
        setThemeMode(mode);
        const res = await SaveThemeSettings(mode);
        if (res !== "OK") {
            console.error("Theme save error:", res);
            alert(`Błąd zapisu tematu: ${res}`);
        }
    };

    const isSetupRequired = systemState === "SETUP_REQUIRED" || systemState === "LOADING";

    return (
        <div style={{ display: 'flex', height: '100vh', backgroundColor: '#0f0f11', color: '#e0e0e0', fontFamily: 'system-ui', position: 'relative' }}>
            {/* RADAR / PANEL BOCZNY */}
            <div style={{ width: '280px', borderRight: '1px solid #222', backgroundColor: '#16161a', display: 'flex', flexDirection: 'column', zIndex: 10 }}>
                <div style={{ padding: '20px', borderBottom: '1px solid #222', position: 'relative' }}>
                    <h2 className={rgbMode ? `animate-${themeMode === 'cyber-wave' ? 'cyber-wave' : themeMode === 'neon-pulse' ? 'neon-pulse' : themeMode === 'overdrive-glitch' ? 'overdrive-glitch' : 'rgb-cycle'}` : ""} style={{ margin: 0, fontSize: '18px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', color: rgbMode ? 'transparent' : '#00ffcc' }}>
                        <span>VEXTRO SELF SYNC LAN</span>
                        <Settings size={18} color="#aaa" style={{ cursor: 'pointer' }} onClick={() => setShowSettings(!showSettings)} />
                    </h2>
                    <div style={{ fontSize: '12px', color: '#888', marginTop: '10px' }}>
                        Twoja Tożsamość: <br/>
                        {isSetupRequired ? (
                            <span style={{ color: '#ff4444', fontWeight: 'bold' }}>[ - BRAK TOŻSAMOŚCI - ]</span>
                        ) : (
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '4px', color: '#fff' }}>
                                <DeviceIcon type={localType} color="#00ffcc" />
                                <span>{localId}</span>
                            </div>
                        )}
                    </div>
                </div>
                
                <div style={{ flex: 1, padding: '15px', overflowY: 'auto' }}>
                    <h3 style={{ fontSize: '11px', color: '#666', letterSpacing: '1px', marginBottom: '10px' }}>AKTYWNE WĘZŁY ({nodes.length})</h3>
                    {nodes.map(node => (
                        <div key={node.device_id} style={{ 
                            backgroundColor: '#222', padding: '12px', borderRadius: '8px', 
                            marginBottom: '10px', display: 'flex', flexDirection: 'column', gap: '8px'
                        }}>
                            <div style={{ fontSize: '13px', fontWeight: 'bold', display: 'flex', alignItems: 'center', gap: '8px' }}>
                                <DeviceIcon type={node.device_type} color="#aaa" />
                                {node.device_id === localId ? `${node.device_id} (Ty)` : node.device_id}
                            </div>
                            {node.device_id !== localId && (
                                <div style={{ display: 'flex', gap: '5px' }}>
                                    <button onClick={() => handleSendFile(node.device_id)} style={{
                                        backgroundColor: '#333', color: '#fff', border: 'none', flex: 1,
                                        padding: '6px', borderRadius: '4px', cursor: 'pointer', fontSize: '11px'
                                    }} onMouseOver={(e) => e.currentTarget.style.backgroundColor = '#005f99'}
                                       onMouseOut={(e) => e.currentTarget.style.backgroundColor = '#333'}>
                                        📄 Wyślij
                                    </button>
                                    {!savedDevices.find(sd => sd.device_id === node.device_id) && (
                                        <button onClick={() => handleSaveDevice(node.device_id, node.device_type)} style={{
                                            backgroundColor: '#333', color: '#fff', border: 'none', 
                                            padding: '6px', borderRadius: '4px', cursor: 'pointer', fontSize: '11px'
                                        }} title="Dodaj do moich urządzeń"
                                        onMouseOver={(e) => e.currentTarget.style.backgroundColor = '#ffaa00'}
                                        onMouseOut={(e) => e.currentTarget.style.backgroundColor = '#333'}>
                                            <Star size={14} />
                                        </button>
                                    )}
                                </div>
                            )}
                        </div>
                    ))}

                    <h3 style={{ fontSize: '11px', color: '#666', letterSpacing: '1px', marginTop: '20px', marginBottom: '10px' }}>MOJE URZĄDZENIA ({savedDevices.length})</h3>
                    {savedDevices.map(sd => {
                        const isOnline = nodes.some(n => n.device_id === sd.device_id);
                        return (
                            <div key={sd.device_id} style={{ 
                                backgroundColor: isOnline ? '#2a2a30' : '#1a1a1a', padding: '10px', borderRadius: '8px', 
                                marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '8px', opacity: isOnline ? 1 : 0.6
                            }}>
                                <DeviceIcon type={sd.device_type} color={isOnline ? "#00ffcc" : "#555"} size={14} />
                                <div style={{ flex: 1, fontSize: '12px' }}>{sd.device_id}</div>
                                <div style={{ fontSize: '10px', color: isOnline ? '#00ffcc' : '#555' }}>
                                    {isOnline ? 'Online' : 'Offline'}
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>

            {/* GŁÓWNY PANEL CZATU */}
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', position: 'relative' }}>
                <div style={{ flex: 1, overflowY: 'auto', padding: '20px', display: 'flex', flexDirection: 'column', gap: '15px' }}>
                    {messages.length === 0 ? <div style={{ textAlign: 'center', color: '#555' }}>Brak wiadomości.</div> : 
                        messages.map((msg, idx) => {
                            const isMe = msg.senderId === localId;
                            return (
                                <div key={idx} style={{ 
                                    alignSelf: isMe ? 'flex-end' : 'flex-start', backgroundColor: isMe ? '#005f99' : '#222226', 
                                    padding: '12px 16px', borderRadius: '12px', borderBottomRightRadius: isMe ? '2px' : '12px',
                                    borderBottomLeftRadius: isMe ? '12px' : '2px', maxWidth: '75%'
                                }}>
                                    {!isMe && <div style={{ fontSize: '10px', color: '#00ffcc', marginBottom: '6px' }}>{msg.senderId}</div>}
                                    <div style={{ fontSize: '14px' }}>{msg.content}</div>
                                    <div style={{ fontSize: '9px', color: '#aaa', marginTop: '6px', textAlign: 'right' }}>
                                        {new Date(msg.timestamp).toLocaleTimeString()}
                                    </div>
                                </div>
                            );
                        })
                    }
                    <div ref={chatEndRef} />
                </div>
                
                {/* WPROWADZANIE */}
                <div style={{ padding: '20px', borderTop: '1px solid #222', display: 'flex', gap: '10px', alignItems: 'center' }}>
                    <button onClick={() => setShowFileModal(true)} disabled={isSetupRequired} title="Wyślij plik" style={{
                        padding: '10px', borderRadius: '8px', border: '1px solid #333', backgroundColor: isSetupRequired ? '#222' : '#1a1a20', color: isSetupRequired ? '#555' : '#00ffcc', cursor: isSetupRequired ? 'not-allowed' : 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center'
                    }}>
                        <Paperclip size={20} />
                    </button>
                    <input value={input} onChange={(e) => setInput(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && handleSendMsg()}
                        disabled={isSetupRequired}
                        placeholder={isSetupRequired ? "Czat zablokowany..." : "Napisz..."} 
                        style={{ flex: 1, padding: '14px', borderRadius: '8px', border: '1px solid #333', backgroundColor: '#0f0f11', color: 'white', outline: 'none' }} />
                    <button onClick={handleSendMsg} disabled={isSetupRequired}
                        style={{ padding: '0 25px', borderRadius: '8px', border: 'none', backgroundColor: isSetupRequired ? '#555' : '#00ffcc', color: '#000', fontWeight: 'bold', cursor: isSetupRequired ? 'not-allowed' : 'pointer', height: '46px' }}>
                        WYŚLIJ
                    </button>
                </div>

                {/* GLASSMORPHISM OVERLAY (BLOKADA) */}
                {isSetupRequired && !showSettings && (
                    <div style={{
                        position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
                        backgroundColor: 'rgba(15, 15, 17, 0.4)', backdropFilter: 'blur(8px)',
                        display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', zIndex: 20
                    }}>
                        <AlertCircle size={48} color="#ff4444" style={{ marginBottom: '20px' }} />
                        <h2 style={{ color: '#fff', marginBottom: '10px' }}>Urządzenie Nieskonfigurowane</h2>
                        <p style={{ color: '#aaa', marginBottom: '20px' }}>Skonfiguruj tożsamość, aby dołączyć do sieci LAN.</p>
                        <button onClick={() => setShowSettings(true)} style={{
                            padding: '12px 24px', borderRadius: '8px', border: 'none', backgroundColor: '#00ffcc', 
                            color: '#000', fontWeight: 'bold', cursor: 'pointer', fontSize: '14px'
                        }}>
                            Skonfiguruj Urządzenie
                        </button>
                    </div>
                )}
            </div>

            {/* PANEL USTAWIEŃ (MODAL / OVERLAY) */}
            {showSettings && (
                <div style={{
                    position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
                    backgroundColor: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)', zIndex: 50, display: 'flex', alignItems: 'center', justifyContent: 'center'
                }}>
                    <div style={{
                        backgroundColor: '#101014', padding: '30px', borderRadius: '16px', width: '500px', maxHeight: '90vh', overflowY: 'auto',
                        border: '1px solid #333', boxShadow: '0 10px 40px rgba(0,0,0,0.8)'
                    }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                            <h2 style={{ margin: 0, color: '#fff', fontSize: '22px' }}>Ustawienia VEXTRO</h2>
                            {!isSetupRequired && <X size={24} color="#aaa" style={{ cursor: 'pointer' }} onClick={() => setShowSettings(false)} />}
                        </div>
                        
                        {/* 1. Tożsamość (Glass Card) */}
                        <div className="glass-card">
                            <h3 style={{ margin: '0 0 15px 0', color: '#fff', fontSize: '15px' }}>1. Tożsamość w Sieci</h3>
                            <div style={{ marginBottom: '15px' }}>
                                <label style={{ display: 'block', marginBottom: '6px', fontSize: '12px', color: '#aaa' }}>Nazwa urządzenia</label>
                                <input value={isSetupRequired ? setupName : localId} 
                                    onChange={(e) => setSetupName(e.target.value)} 
                                    disabled={!isSetupRequired}
                                    placeholder="Np. Janek-PC"
                                    style={{ width: '100%', padding: '10px', borderRadius: '6px', border: '1px solid #444', backgroundColor: isSetupRequired ? '#0f0f11' : '#1a1a20', color: isSetupRequired ? '#fff' : '#888', outline: 'none', boxSizing: 'border-box' }} />
                            </div>
                            <div>
                                <label style={{ display: 'block', marginBottom: '6px', fontSize: '12px', color: '#aaa' }}>Typ sprzętu</label>
                                <select value={isSetupRequired ? setupType : localType} 
                                    onChange={(e) => setSetupType(e.target.value)}
                                    disabled={!isSetupRequired}
                                    style={{ width: '100%', padding: '10px', borderRadius: '6px', border: '1px solid #444', backgroundColor: isSetupRequired ? '#0f0f11' : '#1a1a20', color: isSetupRequired ? '#fff' : '#888', outline: 'none', boxSizing: 'border-box' }}>
                                    {DEVICE_TYPES.map(dt => (
                                        <option key={dt.value} value={dt.value}>{dt.label}</option>
                                    ))}
                                </select>
                            </div>
                            {isSetupRequired && (
                                <button onClick={handleSetupSubmit} style={{
                                    marginTop: '15px', width: '100%', padding: '10px', borderRadius: '6px', border: 'none', backgroundColor: '#00ffcc', color: '#000', fontWeight: 'bold', cursor: 'pointer'
                                }}>Zapisz Tożsamość</button>
                            )}
                        </div>

                        {/* 2. Transfer i System (Glass Card) */}
                        <div className="glass-card" style={{ opacity: isSetupRequired ? 0.5 : 1, pointerEvents: isSetupRequired ? 'none' : 'auto' }}>
                            <h3 style={{ margin: '0 0 15px 0', color: '#fff', fontSize: '15px' }}>2. Transfer i System</h3>

                            <div style={{ marginBottom: '15px' }}>
                                <label style={{ display: 'block', marginBottom: '6px', fontSize: '12px', color: '#aaa' }}>Ścieżka pobierania (Download Path)</label>
                                <div style={{ display: 'flex', gap: '10px' }}>
                                    <input value={downloadPath} disabled style={{ flex: 1, padding: '10px', borderRadius: '6px', border: '1px solid #444', backgroundColor: '#1a1a20', color: '#aaa', outline: 'none' }} />
                                    <button onClick={() => alert("W etapie 2: Wywołanie okna wyboru folderu!")} style={{ padding: '0 15px', borderRadius: '6px', border: '1px solid #555', backgroundColor: '#333', color: '#fff', cursor: 'pointer' }}>Zmień</button>
                                </div>
                            </div>

                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '15px' }}>
                                <div>
                                    <div style={{ color: '#fff', fontSize: '14px' }}>Auto-Akceptacja małych plików</div>
                                    <div style={{ color: '#aaa', fontSize: '11px' }}>Automatycznie odbieraj pliki poniżej 50 MB</div>
                                </div>
                                <label className="toggle-switch">
                                    <input type="checkbox" checked={autoAccept} onChange={(e) => setAutoAccept(e.target.checked)} />
                                    <span className="slider"></span>
                                </label>
                            </div>

                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '15px' }}>
                                <div>
                                    <div style={{ color: '#fff', fontSize: '14px' }}>Wycisz powiadomienia (Mute)</div>
                                    <div style={{ color: '#aaa', fontSize: '11px' }}>Zablokuj dźwięki systemowe podczas odbioru</div>
                                </div>
                                <label className="toggle-switch">
                                    <input type="checkbox" checked={muteNotifications} onChange={(e) => setMuteNotifications(e.target.checked)} />
                                    <span className="slider"></span>
                                </label>
                            </div>

                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                <div>
                                    <div style={{ color: '#fff', fontSize: '14px' }}>Animacja RGB Nagłówka</div>
                                    <div style={{ color: '#aaa', fontSize: '11px' }}>Przełącz na statyczny klasyczny cyjan</div>
                                </div>
                                <label className="toggle-switch">
                                    <input type="checkbox" checked={rgbMode} onChange={(e) => setRgbMode(e.target.checked)} />
                                    <span className="slider"></span>
                                </label>
                            </div>
                        </div>

                        {/* 3. Personalizacja RGB (Glass Card) */}
                        <div className="glass-card" style={{ opacity: isSetupRequired ? 0.5 : 1, pointerEvents: isSetupRequired ? 'none' : 'auto' }}>
                            <h3 style={{ margin: '0 0 15px 0', color: '#fff', fontSize: '15px' }}>3. Personalizacja RGB</h3>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                                {[
                                    { value: 'static-minimal', label: 'Static Minimal', color: '#00ffcc', desc: 'Czysty, minimalistyczny wygląd' },
                                    { value: 'cyber-wave', label: 'Cyber Wave', color: '#00ffff', desc: 'Falista animacja z głęboką głębią' },
                                    { value: 'neon-pulse', label: 'Neon Pulse', color: '#ff00ff', desc: 'Pulsujący neon w magenta' },
                                    { value: 'overdrive-glitch', label: 'Overdrive Glitch', color: '#ff0080', desc: 'Chaotycna, glitch\'owa aberracja' }
                                ].map(mode => (
                                    <div
                                        key={mode.value}
                                        onClick={() => handleThemeModeChange(mode.value)}
                                        style={{
                                            padding: '12px',
                                            borderRadius: '8px',
                                            border: themeMode === mode.value ? `2px solid ${mode.color}` : '1px solid #444',
                                            backgroundColor: themeMode === mode.value ? 'rgba(30, 30, 36, 0.6)' : 'rgba(30, 30, 36, 0.3)',
                                            cursor: 'pointer',
                                            transition: 'all 0.2s',
                                            display: 'flex',
                                            alignItems: 'center',
                                            gap: '12px'
                                        }}
                                        onMouseOver={(e) => {
                                            e.currentTarget.style.backgroundColor = 'rgba(30, 30, 36, 0.5)';
                                            e.currentTarget.style.borderColor = mode.color;
                                        }}
                                        onMouseOut={(e) => {
                                            e.currentTarget.style.backgroundColor = themeMode === mode.value ? 'rgba(30, 30, 36, 0.6)' : 'rgba(30, 30, 36, 0.3)';
                                            e.currentTarget.style.borderColor = themeMode === mode.value ? mode.color : '#444';
                                        }}
                                    >
                                        <div style={{
                                            width: '16px',
                                            height: '16px',
                                            borderRadius: '50%',
                                            border: `2px solid ${mode.color}`,
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'center',
                                            backgroundColor: themeMode === mode.value ? mode.color : 'transparent',
                                            flexShrink: 0
                                        }}>
                                            {themeMode === mode.value && <div style={{ width: '4px', height: '4px', backgroundColor: '#000', borderRadius: '50%' }} />}
                                        </div>
                                        <div>
                                            <div style={{ color: mode.color, fontSize: '13px', fontWeight: 'bold' }}>{mode.label}</div>
                                            <div style={{ color: '#888', fontSize: '11px' }}>{mode.desc}</div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>

                        {/* 4. Strefa Zagrożenia (Glass Card) */}
                        <div className="glass-card" style={{ borderColor: 'rgba(255, 68, 68, 0.3)', opacity: isSetupRequired ? 0.5 : 1, pointerEvents: isSetupRequired ? 'none' : 'auto', marginBottom: 0 }}>
                            <h3 style={{ margin: '0 0 15px 0', color: '#ff4444', fontSize: '15px' }}>4. Strefa Zagrożenia</h3>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                <div style={{ color: '#aaa', fontSize: '12px', flex: 1, paddingRight: '15px' }}>Trwale usuwa całą historię czatu z sieci LAN na tym węźle.</div>
                                <button onClick={() => { if(window.confirm("Na pewno usunąć czat?")) alert("W etapie 5: Wysłanie IPC czyszczącego czat!"); }} style={{
                                    padding: '10px 15px', borderRadius: '6px', border: 'none', backgroundColor: '#ff4444', color: '#fff', fontWeight: 'bold', cursor: 'pointer', fontSize: '12px'
                                }}>Wyczyść Czat</button>
                            </div>
                        </div>

                    </div>
                </div>
            )}

            {/* MODAL WYBORU ODBIORCY PLIKU */}
            {showFileModal && (
                <div style={{
                    position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
                    backgroundColor: 'rgba(0,0,0,0.7)', zIndex: 50, display: 'flex', alignItems: 'center', justifyContent: 'center'
                }}>
                    <div style={{
                        backgroundColor: '#16161a', padding: '30px', borderRadius: '12px', width: '400px',
                        border: '1px solid #333', boxShadow: '0 10px 30px rgba(0,0,0,0.5)', display: 'flex', flexDirection: 'column', maxHeight: '80vh'
                    }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                            <h2 style={{ margin: 0, color: '#fff', fontSize: '18px' }}>Wybierz odbiorcę pliku</h2>
                            <X size={20} color="#aaa" style={{ cursor: 'pointer' }} onClick={() => setShowFileModal(false)} />
                        </div>
                        
                        <div style={{ overflowY: 'auto', flex: 1, paddingRight: '5px' }}>
                            {nodes.filter(n => n.device_id !== localId).length === 0 ? (
                                <div style={{ color: '#aaa', textAlign: 'center', padding: '20px' }}>Brak innych aktywnych urządzeń w sieci.</div>
                            ) : (
                                nodes.filter(n => n.device_id !== localId).map(node => (
                                    <div key={node.device_id} onClick={() => { setShowFileModal(false); handleSendFile(node.device_id); }} style={{
                                        padding: '12px', backgroundColor: '#222', borderRadius: '8px', marginBottom: '10px',
                                        display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer', border: '1px solid transparent'
                                    }} onMouseOver={(e) => e.currentTarget.style.borderColor = '#00ffcc'}
                                       onMouseOut={(e) => e.currentTarget.style.borderColor = 'transparent'}>
                                        <DeviceIcon type={node.device_type} color="#00ffcc" size={20} />
                                        <div style={{ color: '#fff', fontSize: '14px', fontWeight: 'bold' }}>{node.device_id}</div>
                                    </div>
                                ))
                            )}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

export default App;