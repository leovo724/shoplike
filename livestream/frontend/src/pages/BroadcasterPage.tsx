import { useEffect, useRef, useState } from "react";
import {
  LiveKitRoom,
  useDataChannel,
  useLocalParticipant,
  useParticipants,
  useRoomContext,
  useTracks,
  VideoTrack,
} from "@livekit/components-react";
import "@livekit/components-styles";
import { Track } from "livekit-client";

import {
  createStream,
  endStream,
  kickParticipant,
  blockParticipant,
  type CreateStreamResponse,
} from "../api/livestream";
import { getShopProducts, type ShopProduct } from "../api/shop";
const PRODUCT_LIMIT = 20;
import useChat from "../hooks/useChat";

// ─── Helpers ───────────────────────────────────────────────────────────────────

function formatTime(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  return [h, m, s].map((v) => String(v).padStart(2, "0")).join(":");
}

function getCookie(name: string): string | null {
  const match = document.cookie.match(new RegExp(`(?:^|;\\s*)${name}=([^;]*)`));
  return match ? decodeURIComponent(match[1]) : null;
}

// ─── SVG Icons ─────────────────────────────────────────────────────────────────

const EyeIcon = () => (
  <svg
    width="15"
    height="15"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
  >
    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
    <circle cx="12" cy="12" r="3" />
  </svg>
);

const CameraIcon = () => (
  <svg
    width="20"
    height="20"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
  >
    <path d="M23 7l-7 5 7 5V7z" />
    <rect x="1" y="5" width="15" height="14" rx="2" ry="2" />
  </svg>
);

const CameraOffIcon = () => (
  <svg
    width="20"
    height="20"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
  >
    <path d="M16 16v1a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h2m5.66 0H14a2 2 0 0 1 2 2v3.34l1 1L23 7v10" />
    <line x1="1" y1="1" x2="23" y2="23" />
  </svg>
);

const MicIcon = ({ off }: { off?: boolean }) => (
  <svg
    width="20"
    height="20"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
  >
    {off ? (
      <>
        <line x1="1" y1="1" x2="23" y2="23" />
        <path d="M9 9v3a3 3 0 0 0 5.12 2.12M15 9.34V4a3 3 0 0 0-5.94-.6" />
        <path d="M17 16.95A7 7 0 0 1 5 12v-2m14 0v2a7 7 0 0 1-.11 1.23" />
        <line x1="12" y1="19" x2="12" y2="23" />
        <line x1="8" y1="23" x2="16" y2="23" />
      </>
    ) : (
      <>
        <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z" />
        <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
        <line x1="12" y1="19" x2="12" y2="23" />
        <line x1="8" y1="23" x2="16" y2="23" />
      </>
    )}
  </svg>
);

const BagIcon = () => (
  <svg
    width="22"
    height="22"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
  >
    <path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z" />
    <line x1="3" y1="6" x2="21" y2="6" />
    <path d="M16 10a4 4 0 0 1-8 0" />
  </svg>
);

const ChatIcon = () => (
  <svg
    width="22"
    height="22"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
  >
    <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
  </svg>
);

const PeopleIcon = () => (
  <svg
    width="20"
    height="20"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
  >
    <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
    <circle cx="9" cy="7" r="4" />
    <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
    <path d="M16 3.13a4 4 0 0 1 0 7.75" />
  </svg>
);

const DashboardIcon = () => (
  <svg
    width="28"
    height="28"
    viewBox="0 0 24 24"
    fill="none"
    stroke="#1a9e6e"
    strokeWidth="2.5"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <rect x="3" y="3" width="7" height="7" rx="1" />
    <rect x="14" y="3" width="7" height="7" rx="1" />
    <rect x="3" y="14" width="7" height="7" rx="1" />
    <rect x="14" y="14" width="7" height="7" rx="1" />
  </svg>
);

// ─── End-stream confirmation modal ─────────────────────────────────────────────

interface EndModalProps {
  onConfirm: () => void;
  onCancel: () => void;
}

const EndModal = ({ onConfirm, onCancel }: EndModalProps) => (
  <div
    style={{
      position: "fixed",
      inset: 0,
      zIndex: 100,
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      background: "rgba(0,0,0,0.75)",
    }}
  >
    <div
      style={{
        background: "#1c1c1c",
        borderRadius: "20px",
        padding: "32px 28px 24px",
        width: "380px",
        maxWidth: "90vw",
        display: "flex",
        flexDirection: "column",
        gap: "20px",
      }}
    >
      <div
        style={{
          width: "52px",
          height: "52px",
          borderRadius: "50%",
          background: "#3a1010",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <svg
          width="26"
          height="26"
          viewBox="0 0 24 24"
          fill="none"
          stroke="#e53e3e"
          strokeWidth="2.5"
          strokeLinecap="round"
        >
          <circle cx="12" cy="12" r="10" />
          <line x1="12" y1="8" x2="12" y2="12" />
          <line x1="12" y1="16" x2="12.01" y2="16" />
        </svg>
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
        <span style={{ color: "#fff", fontSize: "20px", fontWeight: 700 }}>
          End Livestream?
        </span>
        <span style={{ color: "#999", fontSize: "14px", lineHeight: 1.5 }}>
          Are you sure you want to end the livestream? This action will
          disconnect all current viewers.
        </span>
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
        <button
          onClick={onConfirm}
          style={{
            background: "#e53e3e",
            color: "#fff",
            border: "none",
            borderRadius: "12px",
            padding: "14px",
            fontSize: "15px",
            fontWeight: 700,
            cursor: "pointer",
            width: "100%",
          }}
        >
          Confirm &amp; End
        </button>
        <button
          onClick={onCancel}
          style={{
            background: "#2a2a2a",
            color: "#fff",
            border: "none",
            borderRadius: "12px",
            padding: "14px",
            fontSize: "15px",
            fontWeight: 600,
            cursor: "pointer",
            width: "100%",
          }}
        >
          Cancel
        </button>
      </div>
    </div>
  </div>
);

// ─── Broadcast summary screen ──────────────────────────────────────────────────

interface SummaryProps {
  duration: number;
  peakViewers: number;
  onRestart: () => void;
}

const BroadcastSummary = ({
  duration,
  peakViewers,
  onRestart,
}: SummaryProps) => (
  <div
    style={{
      width: "100vw",
      height: "100vh",
      background: "#ebebeb",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      fontFamily: "system-ui, sans-serif",
    }}
  >
    <div
      style={{
        background: "#fff",
        borderRadius: "20px",
        padding: "40px 36px 32px",
        width: "460px",
        maxWidth: "90vw",
        boxShadow: "0 4px 32px rgba(0,0,0,0.08)",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: "20px",
        textAlign: "center",
      }}
    >
      {/* Green icon */}
      <div
        style={{
          width: "64px",
          height: "64px",
          borderRadius: "50%",
          background: "#d6f5e8",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <DashboardIcon />
      </div>

      {/* Title + subtitle */}
      <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
        <span style={{ color: "#111", fontSize: "24px", fontWeight: 700 }}>
          Broadcast Dashboard
        </span>
        <span style={{ color: "#888", fontSize: "14px", lineHeight: 1.6 }}>
          Session ended successfully. Here's a quick summary
          <br />
          of your performance.
        </span>
      </div>

      {/* Stats row */}
      <div style={{ display: "flex", gap: "12px", width: "100%" }}>
        {[
          { label: "DURATION", value: formatTime(duration) },
          { label: "PEAK VIEWERS", value: String(peakViewers) },
        ].map(({ label, value }) => (
          <div
            key={label}
            style={{
              flex: 1,
              background: "#f5f5f5",
              borderRadius: "12px",
              padding: "16px 12px",
              display: "flex",
              flexDirection: "column",
              gap: "6px",
            }}
          >
            <span
              style={{
                color: "#aaa",
                fontSize: "11px",
                fontWeight: 600,
                letterSpacing: "0.08em",
              }}
            >
              {label}
            </span>
            <span
              style={{
                color: "#111",
                fontSize: "20px",
                fontWeight: 700,
                fontVariantNumeric: "tabular-nums",
              }}
            >
              {value}
            </span>
          </div>
        ))}
      </div>

      {/* CTA */}
      <button
        onClick={onRestart}
        style={{
          background: "#111",
          color: "#fff",
          border: "none",
          borderRadius: "12px",
          padding: "15px",
          fontSize: "15px",
          fontWeight: 700,
          cursor: "pointer",
          width: "100%",
        }}
      >
        Start New Broadcast
      </button>
    </div>
  </div>
);

// ─── Inner component (must live inside <LiveKitRoom>) ──────────────────────────

interface BroadcasterControlsProps {
  roomName: string;
  onStreamEnd: (summary: { duration: number; peakViewers: number }) => void;
}

const BroadcasterControls = ({
  roomName,
  onStreamEnd,
}: BroadcasterControlsProps) => {
  const { localParticipant } = useLocalParticipant();
  const room = useRoomContext();
  const [isMuted, setIsMuted] = useState(false);
  const [isCameraOff, setIsCameraOff] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [showEndModal, setShowEndModal] = useState(false);
  const [recentJoin, setRecentJoin] = useState<string | null>(null);
  const [showShop, setShowShop] = useState(false);
  const [showChat, setShowChat] = useState(true);
  const [showViewers, setShowViewers] = useState(false);
  const [participantActions, setParticipantActions] = useState<Record<string, "kicking" | "blocking">>({});
  const [pinnedProduct, setPinnedProduct] = useState<ShopProduct | null>(null);
  const [showPinnedCard, setShowPinnedCard] = useState(false);
  const [products, setProducts] = useState<ShopProduct[]>([]);
  const [productsLoading, setProductsLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [productPage, setProductPage] = useState(1);
  const loadedCountRef = useRef(0);
  const sentinelRef = useRef<HTMLDivElement>(null);
  const productListRef = useRef<HTMLDivElement>(null);

  const { send: sendFeatured } = useDataChannel("featured", () => {});

  // Fetch one page of products; page 1 = initial load
  useEffect(() => {
    let cancelled = false;
    const isFirst = productPage === 1;
    if (isFirst) setProductsLoading(true);
    else setLoadingMore(true);

    getShopProducts(productPage, PRODUCT_LIMIT)
      .then(({ products: newData, total }) => {
        if (cancelled) return;
        if (isFirst) {
          loadedCountRef.current = newData.length;
          setProducts(newData);
        } else {
          loadedCountRef.current += newData.length;
          setProducts((prev) => [...prev, ...newData]);
        }
        setHasMore(loadedCountRef.current < total);
        if (isFirst) setProductsLoading(false);
        else setLoadingMore(false);
      })
      .catch(() => {
        if (cancelled) return;
        if (isFirst) setProductsLoading(false);
        else setLoadingMore(false);
      });
    return () => { cancelled = true; };
  }, [productPage]);

  // IntersectionObserver: when sentinel enters the scrollable list viewport → next page
  useEffect(() => {
    const sentinel = sentinelRef.current;
    const container = productListRef.current;
    if (!sentinel || !container || !hasMore || loadingMore || productsLoading) return;
    const observer = new IntersectionObserver(
      (entries) => { if (entries[0].isIntersecting) setProductPage((p) => p + 1); },
      { root: container, threshold: 0.1 },
    );
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [hasMore, loadingMore, productsLoading]);

  const pinProduct = (product: ShopProduct) => {
    sendFeatured(new TextEncoder().encode(JSON.stringify(product)), {
      reliable: true,
    });
    setPinnedProduct(product);
    setShowPinnedCard(true);
    setShowShop(false);
  };

  const unpinProduct = () => {
    sendFeatured(new TextEncoder().encode(JSON.stringify(null)), {
      reliable: true,
    });
    setPinnedProduct(null);
    setShowPinnedCard(false);
  };

  const handleKick = async (identity: string) => {
    setParticipantActions((prev) => ({ ...prev, [identity]: "kicking" }));
    try {
      await kickParticipant(roomName, identity);
    } finally {
      setParticipantActions((prev) => {
        const next = { ...prev };
        delete next[identity];
        return next;
      });
    }
  };

  const handleBlock = async (identity: string) => {
    setParticipantActions((prev) => ({ ...prev, [identity]: "blocking" }));
    try {
      await blockParticipant(roomName, identity);
    } finally {
      setParticipantActions((prev) => {
        const next = { ...prev };
        delete next[identity];
        return next;
      });
    }
  };

  const streamEndedRef = useRef(false);
  const recentJoinTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const chatBottomRef = useRef<HTMLDivElement>(null);

  const { messages } = useChat(localParticipant.identity || "broadcaster");
  const participants = useParticipants();
  const viewerCount = Math.max(0, participants.length - 1);
  const peakViewers = useRef(0);
  const prevParticipantIds = useRef<Set<string>>(
    new Set(participants.map((p) => p.identity)),
  );

  const cameraTracks = useTracks([Track.Source.Camera], {
    onlySubscribed: false,
  });
  const localCameraTrack = cameraTracks.find((ref) => ref.participant.isLocal);

  // Elapsed timer
  useEffect(() => {
    const id = setInterval(() => setElapsed((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, []);

  // Track peak viewers
  useEffect(() => {
    if (viewerCount > peakViewers.current) {
      peakViewers.current = viewerCount;
    }
  }, [viewerCount]);

  // Detect new remote participant joins
  useEffect(() => {
    const currentIds = new Set(participants.map((p) => p.identity));
    for (const p of participants) {
      if (!p.isLocal && !prevParticipantIds.current.has(p.identity)) {
        setRecentJoin(p.identity);
        if (recentJoinTimer.current) clearTimeout(recentJoinTimer.current);
        recentJoinTimer.current = setTimeout(() => setRecentJoin(null), 4000);
      }
    }
    prevParticipantIds.current = currentIds;
  }, [participants]);

  const toggleMute = async () => {
    await localParticipant.setMicrophoneEnabled(isMuted);
    setIsMuted((prev) => !prev);
  };

  const toggleCamera = async () => {
    await localParticipant.setCameraEnabled(isCameraOff);
    setIsCameraOff((prev) => !prev);
  };

  const confirmEndStream = async () => {
    streamEndedRef.current = true;
    const summary = { duration: elapsed, peakViewers: peakViewers.current };
    await endStream(roomName);
    await room.disconnect();
    onStreamEnd(summary);
  };

  // Warn before tab close / reload and end the stream if the user leaves
  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      // returnValue is required for Chrome/Edge to show the dialog
      e.returnValue = '';
    };

    const handlePageHide = () => {
      if (!streamEndedRef.current) {
        // keepalive ensures the request survives page teardown
        void fetch(`/api/livestream/${roomName}/end`, {
          method: 'POST',
          keepalive: true,
        });
      }
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    window.addEventListener('pagehide', handlePageHide);
    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
      window.removeEventListener('pagehide', handlePageHide);
    };
  }, [roomName]);

  // Auto-scroll comment feed to latest message
  useEffect(() => {
    chatBottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const initials = (name: string) => name.slice(0, 2).toUpperCase();
  const avatarColors = ["#e53e3e", "#3182ce", "#38a169"];

  const commentNameColors = [
    "#60a5fa",
    "#a78bfa",
    "#34d399",
    "#f472b6",
    "#fb923c",
    "#38bdf8",
  ];
  const getCommentNameColor = (name: string) => {
    let h = 0;
    for (const c of name) h = (h * 31 + c.charCodeAt(0)) & 0xffff;
    return commentNameColors[h % commentNameColors.length];
  };

  return (
    <>
      <div
        style={{
          position: "relative",
          width: "100vw",
          height: "100vh",
          background: "#0d0d0d",
          overflow: "hidden",
          fontFamily: "system-ui, sans-serif",
        }}
      >
        {/* ── Video / camera-off placeholder ── */}
        {localCameraTrack && !isCameraOff ? (
          <VideoTrack
            trackRef={localCameraTrack}
            style={{
              position: "absolute",
              inset: 0,
              width: "100%",
              height: "100%",
              objectFit: "cover",
            }}
          />
        ) : (
          <div
            style={{
              position: "absolute",
              inset: 0,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              gap: "12px",
              color: "#888",
            }}
          >
            <div
              style={{
                width: "80px",
                height: "80px",
                borderRadius: "50%",
                background: "#1a1a1a",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <CameraOffIcon />
            </div>
            <span style={{ fontSize: "14px" }}>Camera is turned off</span>
          </div>
        )}

        {/* ── Top-left: LIVE · viewers · timer · title ── */}
        <div
          style={{
            position: "absolute",
            top: "16px",
            left: "16px",
            display: "flex",
            flexDirection: "column",
            gap: "6px",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <span
              style={{
                background: "#e53e3e",
                color: "#fff",
                fontSize: "12px",
                fontWeight: 700,
                padding: "3px 10px",
                borderRadius: "999px",
                letterSpacing: "0.05em",
              }}
            >
              ● LIVE
            </span>
            <span
              style={{
                display: "flex",
                alignItems: "center",
                gap: "5px",
                background: "rgba(0,0,0,0.55)",
                color: "#fff",
                fontSize: "13px",
                padding: "3px 10px",
                borderRadius: "999px",
              }}
            >
              <EyeIcon /> {viewerCount} watching
            </span>
            <span
              style={{
                background: "rgba(0,0,0,0.55)",
                color: "#fff",
                fontSize: "13px",
                padding: "3px 10px",
                borderRadius: "999px",
                fontVariantNumeric: "tabular-nums",
                letterSpacing: "0.05em",
              }}
            >
              {formatTime(elapsed)}
            </span>
          </div>
          <span
            style={{
              color: "#fff",
              fontSize: "14px",
              fontWeight: 600,
              textShadow: "0 1px 4px rgba(0,0,0,0.8)",
            }}
          >
            {roomName}
          </span>
        </div>

        {/* ── Top-right: camera · mic · end ── */}
        <div
          style={{
            position: "absolute",
            top: "16px",
            right: "16px",
            display: "flex",
            alignItems: "center",
            gap: "10px",
          }}
        >
          <button
            onClick={() => void toggleCamera()}
            title={isCameraOff ? "Turn on camera" : "Turn off camera"}
            style={{
              width: "40px",
              height: "40px",
              borderRadius: "50%",
              border: "none",
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              background: isCameraOff ? "#e53e3e" : "rgba(60,60,60,0.8)",
              color: "#fff",
            }}
          >
            {isCameraOff ? <CameraOffIcon /> : <CameraIcon />}
          </button>
          <button
            onClick={() => void toggleMute()}
            title={isMuted ? "Unmute" : "Mute"}
            style={{
              width: "40px",
              height: "40px",
              borderRadius: "50%",
              border: "none",
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              background: isMuted ? "#e53e3e" : "rgba(60,60,60,0.8)",
              color: "#fff",
            }}
          >
            <MicIcon off={isMuted} />
          </button>
          <button
            onClick={() => setShowEndModal(true)}
            style={{
              display: "flex",
              alignItems: "center",
              gap: "6px",
              background: "rgba(30,30,30,0.85)",
              color: "#fff",
              border: "none",
              borderRadius: "999px",
              padding: "8px 16px",
              fontSize: "13px",
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            × End Session
          </button>
        </div>

        {/* ── Right floating sidebar ── */}
        <div
          style={{
            position: "absolute",
            right: "16px",
            top: "50%",
            transform: "translateY(-50%)",
            display: "flex",
            flexDirection: "column",
            gap: "12px",
          }}
        >
          <button
            onClick={() => { setShowShop((s) => !s); setShowViewers(false); }}
            title="Shop"
            style={{
              width: "48px",
              height: "48px",
              borderRadius: "50%",
              border: "none",
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              background: showShop ? "#6c63ff" : "rgba(40,40,40,0.85)",
              color: "#fff",
            }}
          >
            <BagIcon />
          </button>
          <button
            onClick={() => setShowChat((s) => !s)}
            title="Chat"
            style={{
              width: "48px",
              height: "48px",
              borderRadius: "50%",
              border: "none",
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              background: showChat ? "#6c63ff" : "rgba(40,40,40,0.85)",
              color: "#fff",
            }}
          >
            <ChatIcon />
          </button>
          <button
            onClick={() => { setShowViewers((s) => !s); setShowShop(false); }}
            title="Viewers"
            style={{
              width: "48px",
              height: "48px",
              borderRadius: "50%",
              border: "none",
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              background: showViewers ? "#6c63ff" : "rgba(40,40,40,0.85)",
              color: "#fff",
            }}
          >
            <PeopleIcon />
          </button>
        </div>

        {/* ── Shop product panel ── */}
        {showShop && (
          <div
            style={{
              position: "absolute",
              right: "80px",
              top: "50%",
              transform: "translateY(-50%)",
              width: "300px",
              background: "rgba(28,28,28,0.95)",
              borderRadius: "16px",
              padding: "16px",
              zIndex: 10,
            }}
          >
            <span
              style={{
                color: "#999",
                fontSize: "11px",
                fontWeight: 600,
                letterSpacing: "0.1em",
                textTransform: "uppercase",
              }}
            >
              Select Product to Pin
            </span>
            {pinnedProduct && (
              <div
                style={{
                  marginTop: "8px",
                  display: "flex",
                  alignItems: "center",
                  gap: "8px",
                  background: "rgba(108,99,255,0.2)",
                  borderRadius: "8px",
                  padding: "6px 10px",
                }}
              >
                <span style={{ color: "#a78bfa", fontSize: "12px", flex: 1 }}>
                  Pinned: {pinnedProduct.name}
                </span>
                <button
                  onClick={unpinProduct}
                  style={{
                    background: "none",
                    border: "none",
                    color: "#a78bfa",
                    cursor: "pointer",
                    fontSize: "16px",
                    padding: 0,
                    lineHeight: 1,
                  }}
                >
                  ×
                </button>
              </div>
            )}
            <div
              style={{
                borderTop: "1px solid rgba(255,255,255,0.1)",
                margin: "10px 0",
              }}
            />
            <div
              ref={productListRef}
              style={{
                display: "flex",
                flexDirection: "column",
                gap: "8px",
                maxHeight: "280px",
                overflowY: "auto",
              }}
            >
              {productsLoading ? (
                <span style={{ color: "#666", fontSize: "13px", padding: "8px 0" }}>
                  Loading products...
                </span>
              ) : products.length === 0 ? (
                <span style={{ color: "#666", fontSize: "13px", padding: "8px 0" }}>
                  No products available.
                </span>
              ) : null}
              {products.map((product) => (
                <div
                  key={product.id}
                  onClick={() => pinProduct(product)}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "12px",
                    cursor: "pointer",
                    borderRadius: "10px",
                    padding: "8px",
                    background:
                      pinnedProduct?.id === product.id
                        ? "rgba(108,99,255,0.15)"
                        : "rgba(255,255,255,0.04)",
                    borderLeft:
                      pinnedProduct?.id === product.id
                        ? "3px solid #6c63ff"
                        : "3px solid transparent",
                  }}
                >
                  <img
                    src={product.image}
                    alt={product.name}
                    style={{
                      width: "60px",
                      height: "60px",
                      borderRadius: "8px",
                      objectFit: "cover",
                    }}
                  />
                  <div
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      gap: "2px",
                    }}
                  >
                    <span
                      style={{
                        color: "#fff",
                        fontWeight: 700,
                        fontSize: "14px",
                      }}
                    >
                      {product.name}
                    </span>
                    <span style={{ color: "#999", fontSize: "13px" }}>
                      ${product.price.toFixed(2)}
                    </span>
                  </div>
                </div>
              ))}
              {/* Sentinel: triggers next page load when scrolled into view */}
              <div ref={sentinelRef} style={{ height: 1 }} />
              {loadingMore && (
                <span style={{ color: "#666", fontSize: "12px", textAlign: "center", padding: "4px 0" }}>
                  Loading more…
                </span>
              )}
            </div>
          </div>
        )}

        {/* ── Viewers panel ── */}
        {showViewers && (
          <div
            style={{
              position: "absolute",
              right: "80px",
              top: "50%",
              transform: "translateY(-50%)",
              width: "280px",
              background: "rgba(28,28,28,0.95)",
              borderRadius: "16px",
              padding: "16px",
              zIndex: 10,
            }}
          >
            <span
              style={{
                color: "#999",
                fontSize: "11px",
                fontWeight: 600,
                letterSpacing: "0.1em",
                textTransform: "uppercase",
              }}
            >
              Viewers ({viewerCount})
            </span>
            <div
              style={{
                borderTop: "1px solid rgba(255,255,255,0.1)",
                margin: "10px 0",
              }}
            />
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                gap: "6px",
                maxHeight: "320px",
                overflowY: "auto",
              }}
            >
              {participants.filter((p) => !p.isLocal).length === 0 ? (
                <span style={{ color: "#666", fontSize: "13px", padding: "8px 0" }}>
                  No viewers yet.
                </span>
              ) : (
                participants
                  .filter((p) => !p.isLocal)
                  .map((p) => {
                    const action = participantActions[p.identity];
                    return (
                      <div
                        key={p.identity}
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: "10px",
                          padding: "6px 4px",
                        }}
                      >
                        <div
                          style={{
                            width: "32px",
                            height: "32px",
                            borderRadius: "50%",
                            background: avatarColors[p.identity.charCodeAt(0) % avatarColors.length],
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            color: "#fff",
                            fontSize: "11px",
                            fontWeight: 700,
                            flexShrink: 0,
                          }}
                        >
                          {initials(p.identity)}
                        </div>
                        <span
                          style={{
                            color: "#fff",
                            fontSize: "13px",
                            fontWeight: 600,
                            flex: 1,
                            overflow: "hidden",
                            textOverflow: "ellipsis",
                            whiteSpace: "nowrap",
                          }}
                        >
                          {p.identity}
                        </span>
                        <button
                          onClick={() => void handleKick(p.identity)}
                          disabled={!!action}
                          style={{
                            background: "rgba(251,146,60,0.15)",
                            color: "#fb923c",
                            border: "none",
                            borderRadius: "6px",
                            padding: "4px 10px",
                            fontSize: "12px",
                            fontWeight: 600,
                            cursor: action ? "not-allowed" : "pointer",
                            opacity: action ? 0.5 : 1,
                            flexShrink: 0,
                          }}
                        >
                          {action === "kicking" ? "…" : "Kick"}
                        </button>
                        <button
                          onClick={() => void handleBlock(p.identity)}
                          disabled={!!action}
                          style={{
                            background: "rgba(229,62,62,0.15)",
                            color: "#fc8181",
                            border: "none",
                            borderRadius: "6px",
                            padding: "4px 10px",
                            fontSize: "12px",
                            fontWeight: 600,
                            cursor: action ? "not-allowed" : "pointer",
                            opacity: action ? 0.5 : 1,
                            flexShrink: 0,
                          }}
                        >
                          {action === "blocking" ? "…" : "Block"}
                        </button>
                      </div>
                    );
                  })
              )}
            </div>
          </div>
        )}

        {/* ── Bottom-left: comment feed overlay ── */}
        {showChat && messages.length > 0 && (
          <div
            style={{
              position: "absolute",
              left: "16px",
              bottom: showPinnedCard ? "190px" : "80px",
              width: "300px",
              maxHeight: "220px",
              overflowY: "auto",
              display: "flex",
              flexDirection: "column",
              gap: "6px",
              pointerEvents: "none",
              // hide scrollbar
              msOverflowStyle: "none",
              scrollbarWidth: "none",
            }}
          >
            {messages.slice(-8).map((msg, i) => (
              <div
                key={i}
                style={{
                  fontSize: "13px",
                  lineHeight: 1.4,
                  textShadow: "0 1px 3px rgba(0,0,0,0.9)",
                }}
              >
                <span
                  style={{
                    color: getCommentNameColor(msg.username),
                    fontWeight: 700,
                  }}
                >
                  {msg.username}
                </span>
                <span style={{ color: "#fff" }}>: {msg.message}</span>
              </div>
            ))}
            <div ref={chatBottomRef} />
          </div>
        )}

        {/* ── Bottom-left: pinned product card ── */}
        {showPinnedCard && pinnedProduct && (
          <div
            style={{
              position: "absolute",
              bottom: "80px",
              left: "16px",
              width: "300px",
              background: "rgba(20,20,20,0.92)",
              borderRadius: "14px",
              padding: "12px",
              display: "flex",
              alignItems: "center",
              gap: "12px",
            }}
          >
            <img
              src={pinnedProduct.image}
              alt={pinnedProduct.name}
              style={{
                width: "56px",
                height: "56px",
                borderRadius: "8px",
                objectFit: "cover",
                flexShrink: 0,
              }}
            />
            <div
              style={{
                flex: 1,
                display: "flex",
                flexDirection: "column",
                gap: "3px",
              }}
            >
              <span
                style={{
                  display: "inline-block",
                  background: "rgba(108,99,255,0.25)",
                  color: "#a78bfa",
                  fontSize: "10px",
                  fontWeight: 700,
                  letterSpacing: "0.1em",
                  textTransform: "uppercase",
                  padding: "2px 8px",
                  borderRadius: "999px",
                  alignSelf: "flex-start",
                }}
              >
                Featured
              </span>
              <span
                style={{
                  color: "#fff",
                  fontWeight: 700,
                  fontSize: "15px",
                  lineHeight: 1.2,
                }}
              >
                {pinnedProduct.name}
              </span>
              <span
                style={{ color: "#a78bfa", fontSize: "13px", fontWeight: 600 }}
              >
                ${pinnedProduct.price.toFixed(2)}
              </span>
            </div>
            <button
              onClick={() => setShowPinnedCard(false)}
              style={{
                background: "none",
                border: "none",
                color: "#888",
                cursor: "pointer",
                fontSize: "18px",
                padding: "0 2px",
                lineHeight: 1,
                alignSelf: "flex-start",
              }}
            >
              ×
            </button>
          </div>
        )}

        {/* ── Bottom-left: recent join ── */}
        {recentJoin && (
          <div
            style={{
              position: "absolute",
              bottom: "24px",
              left: "16px",
              display: "flex",
              alignItems: "center",
              gap: "8px",
            }}
          >
            <div style={{ display: "flex" }}>
              {[recentJoin].map((name, i) => (
                <div
                  key={name}
                  style={{
                    width: "32px",
                    height: "32px",
                    borderRadius: "50%",
                    background: avatarColors[i % avatarColors.length],
                    border: "2px solid #0d0d0d",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    color: "#fff",
                    fontSize: "11px",
                    fontWeight: 700,
                    marginLeft: i === 0 ? "0" : "-8px",
                  }}
                >
                  {initials(name)}
                </div>
              ))}
            </div>
            <span
              style={{
                background: "rgba(0,0,0,0.65)",
                color: "#fff",
                fontSize: "12px",
                fontWeight: 600,
                padding: "6px 14px",
                borderRadius: "999px",
                whiteSpace: "nowrap",
              }}
            >
              RECENT JOIN: {recentJoin.toUpperCase()}
            </span>
          </div>
        )}
      </div>

      {showEndModal && (
        <EndModal
          onConfirm={() => void confirmEndStream()}
          onCancel={() => setShowEndModal(false)}
        />
      )}
    </>
  );
};

// ─── Setup card (shown before going live) ──────────────────────────────────────

interface SetupCardProps {
  onGoLive: (title: string, source: string, streamUrl: string) => void;
  isLoading: boolean;
}

const SetupCard = ({ onGoLive, isLoading }: SetupCardProps) => {
  const [title, setTitle] = useState("");
  const [source, setSource] = useState("livekit");
  const [streamUrl, setStreamUrl] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onGoLive(title.trim(), source, streamUrl.trim());
  };

  return (
    <div
      style={{
        minHeight: "100vh",
        background: "#f0f0f3",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
      }}
    >
      <div
        style={{
          background: "#ffffff",
          borderRadius: "20px",
          boxShadow: "0 4px 32px rgba(0,0,0,0.10)",
          padding: "48px 40px 40px",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          width: "340px",
          gap: "16px",
        }}
      >
        <div
          style={{
            width: "64px",
            height: "64px",
            borderRadius: "16px",
            background: "#ededf8",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            marginBottom: "4px",
          }}
        >
          <svg width="30" height="30" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M15 10.5L19.553 7.724A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 13.5V10.5z" fill="#5b5fc7"/>
            <rect x="3" y="7" width="13" height="10" rx="2" fill="#5b5fc7"/>
          </svg>
        </div>

        <h2
          style={{
            margin: 0,
            fontSize: "22px",
            fontWeight: "700",
            color: "#111111",
            textAlign: "center",
          }}
        >
          Ready to go Live?
        </h2>

        <p
          style={{
            margin: 0,
            fontSize: "14px",
            color: "#888888",
            textAlign: "center",
            lineHeight: "1.6",
          }}
        >
          Give your stream a title so viewers know what to expect.
        </p>

        <form onSubmit={handleSubmit} style={{ width: "100%", display: "flex", flexDirection: "column", gap: "12px", marginTop: "8px" }}>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Stream title (optional)"
            style={{
              width: "100%",
              padding: "13px 16px",
              fontSize: "15px",
              border: "1.5px solid #e0e0e0",
              borderRadius: "12px",
              outline: "none",
              boxSizing: "border-box",
              fontFamily: "inherit",
              color: "#111",
            }}
          />
          <select
            value={source}
            onChange={(e) => { setSource(e.target.value); setStreamUrl(""); }}
            style={{
              width: "100%",
              padding: "13px 16px",
              fontSize: "15px",
              border: "1.5px solid #e0e0e0",
              borderRadius: "12px",
              outline: "none",
              boxSizing: "border-box",
              fontFamily: "inherit",
              color: "#111",
              background: "#fff",
              cursor: "pointer",
            }}
          >
            <option value="livekit">LiveKit (Direct)</option>
            <option value="youtube">YouTube</option>
            <option value="twitch">Twitch</option>
            <option value="facebook">Facebook</option>
            <option value="other">Other</option>
          </select>
          {source !== "livekit" && (
            <input
              type="url"
              value={streamUrl}
              onChange={(e) => setStreamUrl(e.target.value)}
              placeholder="Stream watch URL"
              required
              style={{
                width: "100%",
                padding: "13px 16px",
                fontSize: "15px",
                border: "1.5px solid #e0e0e0",
                borderRadius: "12px",
                outline: "none",
                boxSizing: "border-box",
                fontFamily: "inherit",
                color: "#111",
              }}
            />
          )}
          <button
            type="submit"
            disabled={isLoading}
            style={{
              width: "100%",
              padding: "14px 0",
              background: isLoading ? "#555" : "#111111",
              color: "#ffffff",
              border: "none",
              borderRadius: "50px",
              fontSize: "15px",
              fontWeight: "600",
              cursor: isLoading ? "not-allowed" : "pointer",
              letterSpacing: "0.01em",
            }}
          >
            {isLoading ? "Starting..." : "Go Live"}
          </button>
        </form>
      </div>
    </div>
  );
};

// ─── Page component ────────────────────────────────────────────────────────────

interface StreamSummary {
  duration: number;
  peakViewers: number;
}

const BroadcasterPage = () => {
  const [phase, setPhase] = useState<"setup" | "live">("setup");
  const [streamInfo, setStreamInfo] = useState<CreateStreamResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isStarting, setIsStarting] = useState(false);
  const [streamSummary, setStreamSummary] = useState<StreamSummary | null>(null);

  const handleGoLive = async (title: string, source: string, streamUrl: string) => {
    setIsStarting(true);
    setError(null);
    try {
      const merchantId = getCookie("shop_id") ?? "merchant-1";
      const info = await createStream(merchantId, title, source, streamUrl);
      setStreamInfo(info);
      setPhase("live");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Unknown error");
    } finally {
      setIsStarting(false);
    }
  };

  const handleRestart = () => {
    setStreamSummary(null);
    setStreamInfo(null);
    setError(null);
    setPhase("setup");
  };

  if (streamSummary) {
    return (
      <BroadcastSummary
        duration={streamSummary.duration}
        peakViewers={streamSummary.peakViewers}
        onRestart={handleRestart}
      />
    );
  }

  if (phase === "setup") {
    return (
      <>
        <SetupCard onGoLive={(title, source, streamUrl) => void handleGoLive(title, source, streamUrl)} isLoading={isStarting} />
        {error && (
          <div style={{ position: "fixed", bottom: "24px", left: "50%", transform: "translateX(-50%)", background: "#e53e3e", color: "#fff", padding: "10px 20px", borderRadius: "8px", fontSize: "14px" }}>
            {error}
          </div>
        )}
      </>
    );
  }

  if (!streamInfo) {
    return <div style={{ padding: "24px" }}>Creating stream...</div>;
  }

  return (
    <LiveKitRoom
      serverUrl={streamInfo.wsUrl}
      token={streamInfo.token}
      audio
      video
    >
      <BroadcasterControls
        roomName={streamInfo.roomName}
        onStreamEnd={setStreamSummary}
      />
    </LiveKitRoom>
  );
};

export default BroadcasterPage;
