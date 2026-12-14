import type { RoomSpecification } from "@/data/rooms";
import styles from "./RoomVisual.module.css";

interface RoomVisualProps {
  kind: RoomSpecification["visualKind"];
  caption: string;
}

export function RoomVisual({ kind, caption }: RoomVisualProps) {
  return (
    <figure className={styles.visualFrame} data-room-visual={kind}>
      {kind === "ai-pipeline" && (
        <svg
          className={styles.visualSvg}
          viewBox="0 0 640 250"
          fill="none"
          aria-hidden="true"
        >
          <defs>
            <pattern id="ai-grid" width="24" height="24" patternUnits="userSpaceOnUse">
              <path
                d="M 24 0 L 0 0 0 24"
                stroke="rgba(240,236,233,0.1)"
                strokeWidth="0.75"
              />
            </pattern>
          </defs>
          <rect x="0" y="0" width="640" height="250" rx="8" fill="url(#ai-grid)" />
          {/* Pipeline connectors */}
          <path
            d="M116 125 H158 M268 125 H306 M416 125 H454 M528 125 H544"
            stroke="rgba(240,236,233,0.55)"
            strokeWidth="1.5"
            strokeDasharray="4 4"
          />
          <path
            d="M213 76 V98 M213 152 V182 H361 V152"
            stroke="rgba(218,186,138,0.6)"
            strokeWidth="1.25"
          />
          {/* Node 1: Input */}
          <rect x="24" y="96" width="92" height="58" rx="6" fill="rgba(240,236,233,0.08)" stroke="rgba(240,236,233,0.45)" />
          <text x="70" y="121" textAnchor="middle" fill="#F0ECE9" fontSize="12" fontWeight="600">INPUT</text>
          <text x="70" y="139" textAnchor="middle" fill="rgba(240,236,233,0.72)" fontSize="10">User Query</text>
          {/* Node 2: Retrieval */}
          <rect x="158" y="96" width="110" height="58" rx="6" fill="rgba(240,236,233,0.1)" stroke="rgba(218,186,138,0.75)" />
          <text x="213" y="121" textAnchor="middle" fill="#F0ECE9" fontSize="12" fontWeight="600">RETRIEVAL</text>
          <text x="213" y="139" textAnchor="middle" fill="rgba(240,236,233,0.72)" fontSize="10">Vector Lookup</text>
          {/* Corpus Pill */}
          <rect x="158" y="34" width="110" height="42" rx="21" fill="rgba(218,186,138,0.12)" stroke="rgba(218,186,138,0.6)" />
          <text x="213" y="59" textAnchor="middle" fill="#E9D6B6" fontSize="11" fontWeight="500">Indexed Docs</text>
          {/* Node 3: Context */}
          <rect x="306" y="96" width="110" height="58" rx="6" fill="rgba(240,236,233,0.08)" stroke="rgba(240,236,233,0.45)" />
          <text x="361" y="121" textAnchor="middle" fill="#F0ECE9" fontSize="12" fontWeight="600">CONTEXT</text>
          <text x="361" y="139" textAnchor="middle" fill="rgba(240,236,233,0.72)" fontSize="10">Prompt Frame</text>
          {/* Node 4: Model */}
          <rect x="454" y="96" width="74" height="58" rx="6" fill="rgba(240,236,233,0.12)" stroke="rgba(240,236,233,0.7)" />
          <text x="491" y="121" textAnchor="middle" fill="#F0ECE9" fontSize="12" fontWeight="600">MODEL</text>
          <text x="491" y="139" textAnchor="middle" fill="rgba(240,236,233,0.72)" fontSize="10">LLM</text>
          {/* Node 5: Response */}
          <rect x="544" y="96" width="76" height="58" rx="6" fill="rgba(218,186,138,0.18)" stroke="#E9D6B6" />
          <text x="582" y="121" textAnchor="middle" fill="#F0ECE9" fontSize="11" fontWeight="600">OUTPUT</text>
          <text x="582" y="139" textAnchor="middle" fill="rgba(240,236,233,0.8)" fontSize="10">Grounded</text>
          <text x="288" y="204" textAnchor="middle" fill="rgba(218,186,138,0.85)" fontSize="10">
            Traceable Context Window
          </text>
        </svg>
      )}

      {kind === "fullstack-layers" && (
        <svg
          className={styles.visualSvg}
          viewBox="0 0 640 250"
          fill="none"
          aria-hidden="true"
        >
          {/* Browser / Interface Layer */}
          <rect x="34" y="28" width="224" height="192" rx="8" fill="rgba(240,236,233,0.08)" stroke="rgba(240,236,233,0.5)" />
          <line x1="34" y1="54" x2="258" y2="54" stroke="rgba(240,236,233,0.3)" />
          <circle cx="52" cy="41" r="4" fill="rgba(240,236,233,0.5)" />
          <circle cx="66" cy="41" r="4" fill="rgba(240,236,233,0.35)" />
          <rect x="50" y="70" width="192" height="44" rx="4" fill="rgba(240,236,233,0.1)" />
          <rect x="50" y="126" width="90" height="76" rx="4" fill="rgba(240,236,233,0.07)" stroke="rgba(240,236,233,0.28)" />
          <rect x="152" y="126" width="90" height="76" rx="4" fill="rgba(240,236,233,0.07)" stroke="rgba(240,236,233,0.28)" />
          <text x="146" y="96" textAnchor="middle" fill="#F0ECE9" fontSize="11" fontWeight="600">UI COMPONENTS</text>

          {/* API Boundary */}
          <path d="M258 100 H314 M314 148 H258" stroke="rgba(218,186,138,0.8)" strokeWidth="1.5" />
          <rect x="314" y="64" width="136" height="122" rx="8" fill="rgba(218,186,138,0.12)" stroke="rgba(218,186,138,0.65)" />
          <text x="382" y="106" textAnchor="middle" fill="#F0ECE9" fontSize="12" fontWeight="600">API &amp; ROUTES</text>
          <text x="382" y="128" textAnchor="middle" fill="rgba(240,236,233,0.78)" fontSize="10">Typed Contracts</text>
          <text x="382" y="148" textAnchor="middle" fill="rgba(240,236,233,0.78)" fontSize="10">Server Logic</text>

          {/* Data Layer */}
          <path d="M450 125 H492" stroke="rgba(240,236,233,0.6)" strokeWidth="1.5" strokeDasharray="4 3" />
          <rect x="492" y="52" width="114" height="146" rx="8" fill="rgba(240,236,233,0.08)" stroke="rgba(240,236,233,0.5)" />
          <ellipse cx="549" cy="84" rx="34" ry="11" fill="rgba(240,236,233,0.12)" stroke="rgba(240,236,233,0.55)" />
          <path d="M515 84 V156 C515 162 583 162 583 156 V84" stroke="rgba(240,236,233,0.55)" />
          <text x="549" y="130" textAnchor="middle" fill="#F0ECE9" fontSize="11" fontWeight="600">DATA</text>
          <text x="549" y="180" textAnchor="middle" fill="rgba(240,236,233,0.72)" fontSize="10">Schemas</text>
        </svg>
      )}

      {kind === "automation-control" && (
        <svg
          className={styles.visualSvg}
          viewBox="0 0 640 250"
          fill="none"
          aria-hidden="true"
        >
          {/* Connected Workflow Hub */}
          <rect x="34" y="42" width="144" height="62" rx="6" fill="rgba(240,236,233,0.1)" stroke="rgba(240,236,233,0.5)" />
          <text x="106" y="70" textAnchor="middle" fill="#F0ECE9" fontSize="11" fontWeight="600">OPERATIONS</text>
          <text x="106" y="88" textAnchor="middle" fill="rgba(240,236,233,0.72)" fontSize="10">ERP / Transit</text>

          <rect x="34" y="144" width="144" height="62" rx="6" fill="rgba(240,236,233,0.1)" stroke="rgba(240,236,233,0.5)" />
          <text x="106" y="172" textAnchor="middle" fill="#F0ECE9" fontSize="11" fontWeight="600">EVENTS</text>
          <text x="106" y="190" textAnchor="middle" fill="rgba(240,236,233,0.72)" fontSize="10">State Updates</text>

          <path d="M178 73 H248 V125 H276 M178 175 H248 V125" stroke="rgba(240,236,233,0.55)" strokeWidth="1.5" />

          {/* Central Coordinator */}
          <circle cx="332" cy="125" r="56" fill="rgba(240,236,233,0.12)" stroke="rgba(240,236,233,0.75)" strokeWidth="1.5" />
          <circle cx="332" cy="125" r="42" stroke="rgba(218,186,138,0.55)" strokeDasharray="4 4" />
          <text x="332" y="121" textAnchor="middle" fill="#F0ECE9" fontSize="12" fontWeight="600">SYSTEM</text>
          <text x="332" y="138" textAnchor="middle" fill="rgba(240,236,233,0.78)" fontSize="10">Pipeline</text>

          <path d="M388 125 H456" stroke="rgba(218,186,138,0.8)" strokeWidth="1.5" />

          {/* Digital Twin Cube Representation */}
          <rect x="456" y="54" width="148" height="142" rx="8" fill="rgba(240,236,233,0.08)" stroke="rgba(240,236,233,0.48)" />
          <polygon points="530,78 568,98 568,140 530,160 492,140 492,98" fill="rgba(218,186,138,0.14)" stroke="#E9D6B6" strokeWidth="1.4" />
          <path d="M492 98 L530 118 L568 98 M530 118 V160" stroke="#E9D6B6" strokeWidth="1.2" />
          <text x="530" y="182" textAnchor="middle" fill="#F0ECE9" fontSize="10" fontWeight="600">3D TWIN VIEW</text>
        </svg>
      )}

      {kind === "hardware-blueprint" && (
        <svg
          className={styles.visualSvg}
          viewBox="0 0 640 250"
          fill="none"
          aria-hidden="true"
        >
          {/* Blueprint Border & Crosshairs */}
          <rect x="16" y="16" width="608" height="218" rx="6" stroke="rgba(240,236,233,0.35)" strokeDasharray="3 3" />
          {/* Guide Rail Assembly */}
          <line x1="60" y1="68" x2="580" y2="68" stroke="rgba(240,236,233,0.7)" strokeWidth="2.5" />
          <line x1="60" y1="186" x2="580" y2="186" stroke="rgba(240,236,233,0.7)" strokeWidth="2.5" />
          {/* Moving Carriage */}
          <rect x="242" y="56" width="146" height="142" rx="6" fill="rgba(240,236,233,0.09)" stroke="#E9D6B6" strokeWidth="1.5" />
          <text x="315" y="96" textAnchor="middle" fill="#F0ECE9" fontSize="11" fontWeight="600">RAIL CARRIAGE</text>
          {/* TT Motors */}
          <rect x="260" y="112" width="44" height="24" rx="3" fill="rgba(218,186,138,0.22)" stroke="#E9D6B6" />
          <rect x="326" y="112" width="44" height="24" rx="3" fill="rgba(218,186,138,0.22)" stroke="#E9D6B6" />
          <text x="315" y="156" textAnchor="middle" fill="rgba(240,236,233,0.8)" fontSize="10">TT Motors + Blower</text>
          {/* Arduino Controller Block */}
          <rect x="60" y="96" width="122" height="64" rx="5" fill="rgba(240,236,233,0.12)" stroke="rgba(240,236,233,0.65)" />
          <text x="121" y="124" textAnchor="middle" fill="#F0ECE9" fontSize="11" fontWeight="600">ARDUINO</text>
          <text x="121" y="142" textAnchor="middle" fill="rgba(240,236,233,0.75)" fontSize="10">Control Signal</text>
          {/* Signal Arrow */}
          <path d="M182 128 H242" stroke="#E9D6B6" strokeWidth="1.5" strokeDasharray="4 3" />
          {/* Motion Direction */}
          <path d="M430 128 H540 M530 120 L540 128 L530 136" stroke="rgba(240,236,233,0.7)" strokeWidth="1.5" />
          <text x="485" y="114" textAnchor="middle" fill="rgba(240,236,233,0.75)" fontSize="10">Rail Travel</text>
        </svg>
      )}

      {kind === "lab-notebook" && (
        <svg
          className={styles.visualSvg}
          viewBox="0 0 640 250"
          fill="none"
          aria-hidden="true"
        >
          {/* Notebook Grid */}
          <defs>
            <pattern id="lab-dots" width="20" height="20" patternUnits="userSpaceOnUse">
              <circle cx="2" cy="2" r="1" fill="rgba(240,236,233,0.18)" />
            </pattern>
          </defs>
          <rect x="16" y="16" width="608" height="218" rx="8" fill="url(#lab-dots)" stroke="rgba(240,236,233,0.22)" />
          {/* Sketch 1: Verlet Pendulum */}
          <line x1="140" y1="44" x2="176" y2="154" stroke="rgba(218,186,138,0.85)" strokeWidth="1.5" />
          <circle cx="140" cy="44" r="4" fill="#E9D6B6" />
          <circle cx="158" cy="99" r="3" fill="rgba(240,236,233,0.65)" />
          <circle cx="176" cy="154" r="12" fill="rgba(218,186,138,0.2)" stroke="#E9D6B6" strokeWidth="1.5" />
          <text x="158" y="198" textAnchor="middle" fill="rgba(240,236,233,0.78)" fontSize="10">Verlet Chain</text>
          {/* Sketch 2: 3D Hinge Arc */}
          <rect x="280" y="64" width="66" height="104" rx="2" stroke="rgba(240,236,233,0.4)" strokeDasharray="3 3" />
          <polygon points="280,64 334,76 334,158 280,168" fill="rgba(240,236,233,0.1)" stroke="#F0ECE9" strokeWidth="1.4" />
          <path d="M346 168 A 66 28 0 0 1 280 184" stroke="rgba(218,186,138,0.7)" strokeDasharray="3 3" />
          <text x="313" y="204" textAnchor="middle" fill="rgba(240,236,233,0.78)" fontSize="10">CSS 3D Hinge</text>
          {/* Sketch 3: Cross-Disciplinary Node */}
          <circle cx="490" cy="116" r="44" stroke="rgba(240,236,233,0.35)" />
          <circle cx="490" cy="116" r="22" stroke="rgba(218,186,138,0.75)" />
          <line x1="430" y1="116" x2="550" y2="116" stroke="rgba(240,236,233,0.25)" />
          <line x1="490" y1="56" x2="490" y2="176" stroke="rgba(240,236,233,0.25)" />
          <text x="490" y="198" textAnchor="middle" fill="rgba(240,236,233,0.78)" fontSize="10">Prototype Study</text>
        </svg>
      )}

      <figcaption className={`mono ${styles.caption}`}>{caption}</figcaption>
    </figure>
  );
}
