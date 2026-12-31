"use client";

import {
  ArrowLeft,
  Award,
  BarChart3,
  BookOpen,
  BriefcaseBusiness,
  Check,
  ChevronRight,
  Clock3,
  Code2,
  Copy,
  Download,
  ExternalLink,
  FileText,
  GraduationCap,
  Home,
  Layers,
  Mail,
  Medal,
  Menu,
  Moon,
  Pause,
  Play,
  RotateCcw,
  Search,
  ShieldCheck,
  Sparkles,
  StepForward,
  Sun,
  Trophy,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import Link from "next/link";
import {
  SiDblp,
  SiGooglescholar,
  SiGithub,
  SiIeee,
  SiOrcid,
  SiResearchgate,
  SiScopus,
  SiWhatsapp,
  SiYoutube,
} from "react-icons/si";
import { FaLinkedinIn } from "react-icons/fa6";
import { useEffect, useMemo, useRef, useState } from "react";
import { SeaBanner, SeaCanvas, SeaFooter, SeaPhotoCredits } from "./Sea";
import { startListening, stopListening } from "./sound-level";
import {
  CitationGrowth,
  CitationRate,
  CitationShare,
  CitationsPerYear,
  CoauthorNetwork,
  HIndexChart,
  MostCitedChart,
  PaperTimeline,
  PapersPerYear,
  QuartileChart,
} from "./charts";
import { startMotion } from "./motion";
import scholarSnapshot from "../public/data/google-scholar.json";
import { CoursePdfViewer } from "./CoursePdfViewer";

import { subscribeVisitorCounter, subscribeScholarSnapshot } from "./firebase";
import type { ScholarPaperMetric, ScholarSnapshot } from "./scholar-data";
import {
  getScholarPaperUrl,
  normalizeScholarTitle,
} from "./scholar-data";
import { SortingVisualizer } from "./sorting/SortingVisualizer";
import { InkoraApp } from "./inkora/InkoraApp";
import { INKORA_INSTALLER_URL } from "./inkora/installer";
import { MSPLiveFrameApp } from "./msp-live-frame/MSPLiveFrameApp";
import { VisionPenPage } from "./vision-pen/VisionPenPage";
import { FilterVerseShell } from "./filterverse/FilterVerseShell";
import { FingerCounterPage } from "./finger-counter/FingerCounterPage";
import { PostureCoachApp } from "./posture-coach/PostureCoachApp";
import { FlipClockPage } from "./flip-clock/FlipClockPage";
import { RamayanPage } from "./ramayan/RamayanPage";
import { BlockchainPage } from "./blockchain/BlockchainPage";
import { CallsPage } from "./calls/CallsPage";
import { NovaLogo } from "./calls/NovaLogo";
import { SECTION_NAME } from "./calls/name";
import { moreMenuGroups } from "./more-menu";
import { sitePublicPath, stripSiteBasePath } from "./site-public-path";

type SectionKey =
  | "home"
  | "blog"
  | "publications"
  | "projects"
  | "sorting-visualizer"
  | "vision-pen"
  | "filterverse"
  | "finger-counter"
  | "posture-coach"
  | "flip-clock"
  | "inkora"
  | "pen-app"
  | "penapp"
  | "msp-live-frame"
  | "mspliveframe"
  | "mriframe"
  | "finger-frame"

  | "cv"
  | "teaching"
  | "data-structures-and-algorithms"
  | "people"
  | "award-fdp"
  | "game"
  | "daily-mantra"
  | "bhagwatgita"
  | "ramayan"
  | "quantum-computation"
  | "blockchain"
  | "scholarnova"
  | "research-calls"
  | "poems"
  | "motivations"
  | "news"
  | "repositories"
  | "books"
  | "profiles";

type Publication = {
  title: string;
  authors: string;
  venue: string;
  year: number;
  citations: number;
  tags: string[];
  abstract: string;
  /** Volume, issue and pages, from Crossref. */
  details: string;
  doi: string;
};

const primaryNav = [
  { label: "Blog", href: "/blog", key: "blog" },
  { label: "Publications", href: "/publications", key: "publications" },
  { label: "Projects", href: "/projects", key: "projects" },
  { label: "CV", href: "/cv", key: "cv" },
  { label: "Teaching", href: "/teaching", key: "teaching" },
  { label: "People", href: "/people", key: "people" },
] as const;

const moreNav = [
  { label: "Filter Verse", href: "/filterverse", key: "filterverse" },
  { label: "Flip Clock", href: "/flip-clock", key: "flip-clock" },
  { label: "Finger Counter", href: "/finger-counter", key: "finger-counter" },
  { label: "Vision Pen", href: "/vision-pen", key: "vision-pen" },
  { label: "MSP Live Frame", href: "/msp-live-frame", key: "msp-live-frame" },
  { label: "Posture Coach", href: "/posture-coach", key: "posture-coach" },
  { label: "Inkora PenApp", href: "/inkora", key: "inkora" },
  { label: "Sorting Visualizer", href: "/sorting-visualizer", key: "sorting-visualizer" },
  { label: "Awards & FDP", href: "/award-fdp", key: "award-fdp" },
  { label: "Game", href: "/game", key: "game" },
  { label: "Daily Mantra", href: "/daily-mantra", key: "daily-mantra" },
  { label: "Bhagwatgita", href: "/bhagwatgita", key: "bhagwatgita" },
  { label: "Ramayan", href: "/ramayan", key: "ramayan" },
  {
    label: "Quantum Computing",
    href: "/quantum-computation",
    key: "quantum-computation",
  },
  { label: "Blockchain", href: "/blockchain", key: "blockchain" },
  { label: SECTION_NAME, href: "/scholarnova", key: "scholarnova" },
  { label: "Poems", href: "/poems", key: "poems" },
  { label: "Motivations", href: "/motivations", key: "motivations" },
] as const;


const publications: Publication[] = [
  {
    title: "Quantum computing applications for Internet of Things",
    authors: "Mritunjay Shall Peelam, Anjaney Asreet Rout, and Vinay Chamola",
    venue: "IET Quantum Communication",
    year: 2024,
    citations: 81,
    tags: ["Q2 Journal", "Scopus Indexed", "Impact Factor: 2.8"],
    details: "vol. 5, no. 2, pp. 103–112",
    doi: "https://doi.org/10.1049/qtc2.12079",
    abstract:
      "The Internet of Things (IoT) ecosystem faces significant bottlenecks in processing power, energy consumption, and security as billions of heterogeneous devices join networks globally. Quantum computing introduces powerful computational paradigms—such as quantum superposition, entanglement, and quantum parallel processing—that promise to revolutionize IoT infrastructures. This paper presents a comprehensive study on quantum computing applications for IoT, detailing post-quantum cryptography, Quantum Key Distribution (QKD), quantum random number generation (QRNG), network routing optimization using quantum approximate optimization algorithms (QAOA), and quantum-assisted sensing. We analyze current hardware limitations, algorithmic readiness, and integration pathways to build quantum-resilient and ultra-efficient next-generation IoT systems.",
  },
  {
    title:
      "QIoTChain: Quantum IoT-blockchain fusion for advanced data protection in Industry 4.0",
    authors:
      "Aditya Kumar Sharma, Mritunjay Shall Peelam, Brijesh Kumar Chaurasia, and Vinay Chamola",
    venue: "IET Blockchain",
    year: 2024,
    citations: 65,
    tags: ["Q2 Journal", "Scopus Indexed"],
    details: "vol. 4, no. 3, pp. 252–262",
    doi: "https://doi.org/10.1049/blc2.12059",
    abstract:
      "Industry 4.0 architectures rely heavily on interconnected Internet of Things (IoT) devices, edge nodes, and automated cyber-physical production systems. However, traditional centralized data management and classical encryption protocols remain vulnerable to single-point failures and future quantum computing decryption attacks. In this paper, we propose QIoTChain, a novel fusion framework combining post-quantum cryptographic primitives, quantum-resistant lattice-based signatures, and distributed ledger technology tailored for smart manufacturing. We design an efficient consensus mechanism to mitigate computational overhead on edge devices while guaranteeing tamper-proof data provenance, automated smart-contract auditing, and end-to-end operational privacy.",
  },
  {
    title:
      "A review on emergency vehicle management for intelligent transportation systems",
    authors:
      "Mritunjay Shall Peelam, Mehul Gera, Vinay Chamola, and Sherali Zeadally",
    venue: "IEEE Transactions on Intelligent Transportation Systems",
    year: 2024,
    citations: 61,
    tags: ["Q1 Journal", "SCIE Indexed", "Impact Factor: 8.4"],
    details: "vol. 25, no. 11, pp. 15229–15246",
    doi: "https://doi.org/10.1109/tits.2024.3440474",
    abstract:
      "Emergency vehicle management (EVM) is vital for minimizing response times during life-threatening medical, fire, and security crises in smart cities. Intelligent Transportation Systems (ITS) leverage real-time traffic signal preemption, dynamic route optimization, vehicle-to-everything (V2X) communications, and edge-fog computing to streamline EV transit. This paper presents an exhaustive survey of EVM frameworks, covering traffic management algorithms, priority signal preemptions, sensor fusion, and multi-agent reinforcement learning. We categorize existing implementations based on communication protocols, centralized versus decentralized control architectures, and evaluate resilience against traffic congestion, communication latency, and cybersecurity vulnerabilities.",
  },
  {
    title:
      "Metaverse for education: Developments, challenges, and future direction",
    authors:
      "Vinay Chamola, Mritunjay Shall Peelam, Uday Mittal, and collaborators",
    venue: "Computer Applications in Engineering Education",
    year: 2025,
    citations: 71,
    tags: ["Q1 Journal", "SCIE Indexed", "Impact Factor: 2.2"],
    details: "vol. 33, no. 3, article e70018",
    doi: "https://doi.org/10.1002/cae.70018",
    abstract:
      "The integration of the Metaverse into educational paradigms offers immersive, interactive, and spatial learning environments that transcend physical boundaries. By unifying Virtual Reality (VR), Augmented Reality (AR), Extended Reality (XR), Artificial Intelligence (AI), and Internet of Things (IoT) sensors, the educational Metaverse enables real-time experiential simulations, digital twin laboratories, and personalized learning pathways. This paper provides a structured review of technological developments in educational metaverse platforms, analyzing pedagogical frameworks, architectural components, and user interaction mechanisms. We examine technical bottlenecks including high rendering latency, privacy preservation, hardware accessibility, and cognitive overload, providing strategic directions for sustainable adoption.",
  },
  {
    title:
      "Unlocking the potential of interconnected blockchains: A comprehensive study of Cosmos blockchain interoperability",
    authors:
      "Mritunjay Shall Peelam, Brijesh Kumar Chaurasia, Aditya Kumar Sharma, Vinay Chamola, and Biplab Sikdar",
    venue: "IEEE Access",
    year: 2024,
    citations: 55,
    tags: ["Q2 Journal", "SCIE Indexed", "Impact Factor: 3.6"],
    details: "vol. 12, pp. 171753–171776",
    doi: "https://doi.org/10.1109/access.2024.3497298",
    abstract:
      "Interoperability remains a fundamental bottleneck in the blockchain ecosystem, where siloed ledgers struggle to communicate, share state, or execute cross-chain transactions securely. The Cosmos network addresses this via Tendermint BFT consensus and the Inter-Blockchain Communication (IBC) protocol. This paper presents a thorough empirical and architectural study of Cosmos blockchain interoperability. We evaluate Tendermint core mechanics, IBC packet relaying, sovereign hub-and-spoke topologies, and cross-chain token transfer dynamics. Furthermore, we benchmark transaction throughput, latency, security models against double-spending and eclipse attacks, highlighting key trade-offs in building scalable multi-chain decentralized finance (DeFi) and enterprise platforms.",
  },
  {
    title:
      "Explorative implementation of quantum key distribution algorithms for secure consumer electronics networks",
    authors: "Mritunjay Shall Peelam, Siva Sai, and Vinay Chamola",
    venue: "IEEE Transactions on Consumer Electronics",
    year: 2024,
    citations: 39,
    tags: ["Q1 Journal", "SCIE Indexed", "Impact Factor: 10.9"],
    details: "vol. 70, no. 3, pp. 5576–5584",
    doi: "https://doi.org/10.1109/tce.2024.3413768",
    abstract:
      "Consumer electronics networks, including smart home gateways, connected wearables, and personal IoT nodes, handle increasingly sensitive user data while possessing constrained memory and processing capabilities. As quantum algorithms advance, conventional public-key cryptography will become vulnerable to compromise. This paper investigates the experimental deployment of Quantum Key Distribution (QKD) protocols—such as BB84 and E91—tailored for resource-bounded consumer electronics. We evaluate key generation rates, quantum bit error rates (QBER), post-processing error reconciliation, and privacy amplification in noise-prone wireless environments, demonstrating the viability of hybrid quantum-classical key exchange mechanisms.",
  },
  {
    title:
      "Future of connectivity: A comprehensive review of innovations and challenges in 7G smart networks",
    authors:
      "Vinay Chamola, Mritunjay Shall Peelam, Mohsen Guizani, and Dusit Niyato",
    venue: "IEEE Open Journal of the Communications Society",
    year: 2025,
    citations: 49,
    tags: ["Q1 Journal", "ESCI Indexed", "Impact Factor: 6.1"],
    details: "vol. 6, pp. 3555–3613",
    doi: "https://doi.org/10.1109/ojcoms.2025.3560035",
    abstract:
      "While 5G deployment matures and 6G research takes shape, the vision of 7G smart networks emerges to address hyper-connected environments requiring sub-millisecond latency, terabit-per-second data rates, and autonomous self-evolving intelligence. 7G networks will integrate space-air-ground-sea integrated networks (SAGSIN), quantum networking, AI-native edge intelligence, holographic communications, and intelligent reflecting surfaces (IRS). This paper delivers a forward-looking survey on 7G architectural innovations, detailing key enabling technologies, spectrum management in terahertz frequencies, semantic communication paradigms, and extreme security frameworks. We discuss critical research challenges including energy consumption, cross-domain management, and protocol standardization.",
  },
  {
    title:
      "Enhancing security using quantum blockchain in consumer IoT networks",
    authors: "Mritunjay Shall Peelam, Vinay Chamola, and Biplab Sikdar",
    venue: "IEEE Transactions on Consumer Electronics",
    year: 2024,
    citations: 38,
    tags: ["Q1 Journal", "SCIE Indexed", "Impact Factor: 10.9"],
    details: "vol. 71, no. 2, pp. 4819–4837, 2025 issue",
    doi: "https://doi.org/10.1109/tce.2024.3512791",
    abstract:
      "The rapid proliferation of consumer Internet of Things (IoT) devices has created vast attack surfaces vulnerable to cyber threats, data tampering, and impending post-quantum cryptographic breaches. Traditional blockchain networks suffer from high computational overhead and vulnerability to Shor's and Grover's quantum search algorithms. This paper introduces a quantum-resistant blockchain framework tailored for consumer IoT networks. By incorporating quantum digital signatures (QDS) and post-quantum cryptographic primitives into a lightweight consensus protocol, the framework ensures immutable data logging, quantum-safe identity verification, and efficient transaction processing without straining resource-constrained consumer devices.",
  },
  {
    title:
      "DemocracyGuard: Blockchain-based secure voting framework for digital democracy",
    authors:
      "Mritunjay Shall Peelam, Gaurav Kumar, Kunjan Shah, and Vinay Chamola",
    venue: "Expert Systems",
    year: 2025,
    citations: 40,
    tags: ["Q2 Journal", "SCIE Indexed", "Impact Factor: 2.3"],
    details: "vol. 42, no. 2, article e13694",
    doi: "https://doi.org/10.1111/exsy.13694",
    abstract:
      "Digital voting systems face intense scrutiny regarding voter anonymity, coercion resistance, ballot verifiability, and resistance against central authority tampering. DemocracyGuard introduces a novel decentralized electronic voting system leveraging permissioned blockchain ledgers, zero-knowledge proofs (ZKP), and ring signatures. Voters execute tamper-evident transactions recorded on a distributed ledger, allowing public end-to-end auditability while strictly preserving voter identity confidentiality. We conduct security evaluations against double-voting, Sybil attacks, and man-in-the-middle exploits, demonstrating low latency and high scalability across national-scale election simulations.",
  },
  {
    title:
      "A comprehensive survey on data converters for IoT applications: Scope, issues and future directions",
    authors: "Buddhi Prakash Sharma, Mritunjay Shall Peelam, Anu Gupta, Chandra Shekhar, and Vinay Chamola",
    venue: "IEEE Internet of Things Journal",
    year: 2025,
    citations: 29,
    tags: ["Q1 Journal", "SCIE Indexed", "Impact Factor: 8.9"],
    details: "vol. 12, no. 12, pp. 18993–19017",
    doi: "https://doi.org/10.1109/jiot.2025.3553153",
    abstract:
      "Analog-to-Digital Converters (ADCs) and Digital-to-Analog Converters (DACs) are fundamental building blocks in Internet of Things (IoT) edge sensors, translating real-world analog signals into digital streams for processing. Designing data converters for IoT requires balancing ultra-low power consumption, high signal-to-noise-and-distortion ratios (SINAD), dynamic range, and compact silicon area. This survey provides an in-depth examination of ADC/DAC architectures—including Successive Approximation Register (SAR), Delta-Sigma (ΔΣ), and Pipelined topologies—optimized for IoT sensor interfaces. We categorize circuit design strategies, trade-offs, and identify emerging trends in neuromorphic and event-driven data conversion.",
  },
  {
    title:
      "V-Track: Blockchain-enabled IoT system for reliable vehicle location verification",
    authors: "Mritunjay Shall Peelam, Kunjan Shah, and Vinay Chamola",
    venue: "Digital Communications and Networks",
    year: 2026,
    citations: 23,
    tags: ["Q1 Journal", "SCIE Indexed", "Impact Factor: 7.5"],
    details: "vol. 12, no. 1, pp. 119–133",
    doi: "https://doi.org/10.1016/j.dcan.2024.08.004",
    abstract:
      "Location-based services in Intelligent Transportation Systems (ITS) rely heavily on Global Positioning System (GPS) data, which is susceptible to spoofing, jamming, and malicious location falsification by rogue drivers or cyber attackers. V-Track presents a decentralized, tamper-proof location verification architecture that fuses IoT onboard diagnostics (OBD), road-side unit (RSU) multi-lateration, and blockchain immutability. Through a consensus mechanism validating spatial-temporal vehicle trajectories, V-Track detects and rejects falsified location claims in real-time, providing reliable proof-of-location for tolling, usage-based insurance, and autonomous fleet dispatching.",
  },
  {
    title:
      "Blockchain-enabled vehicle lifecycle management with predictive maintenance using federated learning",
    authors:
      "Mritunjay Shall Peelam, Kunjan Shah, Vinay Chamola, and Biplab Sikdar",
    venue: "IEEE Transactions on Consumer Electronics",
    year: 2024,
    citations: 19,
    tags: ["Q1 Journal", "SCIE Indexed", "Impact Factor: 10.9"],
    details: "vol. 71, no. 2, pp. 6215–6238, 2025 issue",
    doi: "https://doi.org/10.1109/tce.2024.3487874",
    abstract:
      "Maintaining verifiable vehicle historical records—such as mileage, service history, accident logs, and component wear—is critical for second-hand market valuation and automotive safety. However, centralized databases are vulnerable to data manipulation, while sharing raw vehicle sensor data raises severe user privacy concerns. This paper proposes a hybrid architecture combining permissioned blockchain ledgers with privacy-preserving Federated Learning (FL). Blockchain immutability guarantees verifiable lifecycle logging, while FL nodes collaboratively train predictive maintenance models on distributed onboard diagnostics data without exposing sensitive location or driving pattern history.",
  },
  {
    title: "Enhancing security using quantum computing (ESUQC)",
    authors: "Mritunjay Shall Peelam and Rahul Johari",
    venue:
      "Machine Learning, Advances in Computing, Renewable Energy and Communication",
    year: 2021,
    citations: 11,
    tags: ["Conference", "Scopus Indexed"],
    details: "pp. 227–235",
    doi: "https://doi.org/10.1007/978-981-16-2354-7_21",
    abstract:
      "As classical encryption algorithms face vulnerability against quantum computational capabilities, developing proactive quantum-safe cybersecurity protocols is imperative. This work investigates Quantum Key Distribution (QKD) and quantum-assisted cryptographic protocols designed to enhance communication security in distributed networks. We evaluate quantum mechanical principles including photon polarization, entanglement states, and the No-Cloning Theorem to build eavesdropping-detection mechanisms. Experimental simulation results confirm superior key security and real-time intrusion detection capabilities under adversarial conditions.",
  },
  {
    title:
      "Blockchain-Based Game Theoretical Framework for V2V and V2G Energy Trading in Carbon-Intelligent Internet of Vehicles",
    authors:
      "Mritunjay Shall Peelam, Vinay Chamola, Siva Sai, and Pranay Jalan",
    venue: "IEEE Internet of Things Journal",
    year: 2025,
    citations: 10,
    tags: ["Q1 Journal", "SCIE Indexed", "Impact Factor: 8.9"],
    details: "vol. 12, no. 19, pp. 40034–40053",
    doi: "https://doi.org/10.1109/jiot.2025.3588000",
    abstract:
      "The transition toward carbon-aware smart grids demands decentralized, secure, and incentivized energy trading between Electric Vehicles (EVs), Vehicle-to-Vehicle (V2V) networks, and Vehicle-to-Grid (V2G) infrastructures. This paper presents a decentralized energy trading framework built on Hyperledger Fabric blockchain and Stackelberg game theory. The framework models dynamic pricing strategies, optimizing energy cost for buyers while maximizing revenue for EV suppliers. Smart contracts automate peer-to-peer energy matching, transaction settlement, and carbon-credit tracking, eliminating third-party broker fees while maintaining grid frequency stability.",
  },
  {
    title:
      "Blockchain-enabled intrusion detection systems for real-time vehicle monitoring",
    authors:
      "Mritunjay Shall Peelam, Vinay Chamola, and Brijesh Kumar Chaurasia",
    venue: "Vehicular Communications",
    year: 2025,
    citations: 15,
    tags: ["Q1 Journal", "SCIE Indexed", "Impact Factor: 6.5"],
    details: "vol. 55, article 100961",
    doi: "https://doi.org/10.1016/j.vehcom.2025.100961",
    abstract:
      "Connected and Autonomous Vehicles (CAVs) generate continuous streams of telemetry data via in-vehicle Controller Area Networks (CAN) and external V2X links, making them vulnerable to malware injection, distributed denial-of-service (DDoS), and spoofing attacks. This paper develops a blockchain-enabled collaborative Intrusion Detection System (IDS) for real-time vehicular networks. Edge RSUs inspect telemetry traffic using lightweight machine learning classifiers, while a permissioned blockchain ledger aggregates threat intelligence across regional transportation zones, enabling instant cross-fleet signature updates without central point-of-failure vulnerabilities.",
  },
  {
    title:
      "Decentralized trust: NFT and blockchain-enabled evidence system using fog computing",
    authors:
      "Mritunjay Shall Peelam, Vinay Chamola, Aditya Kumar Sharma, and Brijesh Kumar Chaurasia",
    venue: "Blockchain: Research and Applications",
    year: 2026,
    citations: 15,
    tags: ["Q1 Journal", "ESCI Indexed", "Impact Factor: 5.6"],
    details: "vol. 7, no. 1, article 100321",
    doi: "https://doi.org/10.1016/j.bcra.2025.100321",
    abstract:
      "Forensic evidence management in smart cities and law enforcement requires indisputable chain-of-custody tracking, zero data manipulation, and rapid access across multiple legal and law-enforcement entities. This paper introduces a fog-assisted decentralized evidence management architecture using non-fungible tokens (NFTs) and immutable blockchain ledgers. Digital evidence streams—such as video footage, IoT sensor logs, and biometric data—are captured at fog nodes, hashed into cryptographic NFTs, and recorded on a distributed ledger. This guarantees timestamp integrity, access-control auditing, and tamper-proof legal admissibility.",
  },
  {
    title:
      "Machine Learning Techniques for Wi-Fi CSI-based Recognition and Sensing: A Comprehensive Review",
    authors:
      "Siva Sai, Devansh Sharma, Mritunjay Shall Peelam, Vinay Chamola, Mohsen Guizani, and Dusit Niyato",
    venue: "IEEE Internet of Things Journal",
    year: 2026,
    citations: 12,
    tags: ["Q1 Journal", "SCIE Indexed", "Impact Factor: 8.9"],
    details: "vol. 13, no. 10, pp. 20190–20214",
    doi: "https://doi.org/10.1109/jiot.2026.3657341",
    abstract:
      "Channel State Information (CSI) extracted from commodity Wi-Fi interfaces enables non-intrusive, device-free wireless sensing for human activity recognition, gait analysis, vital sign monitoring, and indoor positioning. By leveraging spatial-temporal amplitude and phase fluctuations, machine learning models decode complex human motions without requiring wearable hardware or cameras. This comprehensive survey systematically reviews ML and deep learning techniques for Wi-Fi CSI sensing. We analyze signal preprocessing, feature extraction, convolutional and recurrent neural network architectures, domain adaptation challenges, and identify key directions for multi-user, multi-environment industrial deployment.",
  },
  {
    title:
      "Blockchain-Enabled Secure V2V and V2G Energy Trading for Carbon-Aware Internet of Energy Networks",
    authors: "Mritunjay Shall Peelam and Vinay Chamola",
    venue: "IEEE Network",
    year: 2026,
    citations: 2,
    tags: ["Q1 Journal", "SCIE Indexed", "Impact Factor: 6.3"],
    details: "vol. 40, no. 2, pp. 97–103",
    doi: "https://doi.org/10.1109/mnet.2025.3619992",
    abstract:
      "Decentralized Internet of Energy (IoE) networks require transparent, carbon-intelligent mechanisms for trading surplus renewable energy among electric vehicles and distributed energy resources. This paper designs a high-throughput blockchain architecture tailored for real-time V2V and V2G carbon-aware energy settlements. Incorporating smart contracts for automated proof-of-energy verification and decentralized key management, the framework ensures secure peer-to-peer micro-transactions, reduces distribution network congestion, and incentivizes green charging behavior through tokenized carbon credits.",
  },
  {
    title:
      "Enhancing Quantum-Resistant Data Privacy in Vehicular Cloud Networks Using NIST-Qualified FALCON Algorithm",
    authors:
      "Mritunjay Shall Peelam, Brijesh Kumar Chaurasia, Man Mohan Shukla, and Vinay Chamola",
    venue: "Vehicular Communications",
    year: 2026,
    citations: 1,
    tags: ["Q1 Journal", "SCIE Indexed", "Impact Factor: 6.5"],
    details: "vol. 58, article 100995",
    doi: "https://doi.org/10.1016/j.vehcom.2025.100995",
    abstract:
      "Vehicular Cloud Networks (VCNs) enable real-time traffic coordination, infotainment, and emergency message dissemination among connected vehicles. However, transmitting sensitive trajectory and diagnostic data exposes networks to quantum-era forgery and eavesdropping. This paper implements and benchmarks the NIST-standardized FALCON (Fast-Fourier lattice-based compact signatures over NTRU) post-quantum digital signature algorithm within VCN nodes. We measure signature generation, verification throughput, packet overhead, and memory consumption on vehicle onboard units, proving that FALCON provides robust quantum resistance with minimal communication latency.",
  },
  {
    title:
      "Blockchain-based framework for global IMEI blacklist management and mobile device theft prevention",
    authors: "Mritunjay Shall Peelam and Vinay Chamola",
    venue: "Blockchain: Research and Applications",
    year: 2027,
    citations: 1,
    tags: ["Q1 Journal", "ESCI Indexed", "Impact Factor: 5.6"],
    details: "vol. 8, no. 1, article 100409",
    doi: "https://doi.org/10.1016/j.bcra.2025.100409",
    abstract:
      "Mobile device theft and unauthorized IMEI reprogramming result in multi-billion dollar losses annually for global telecom operators and consumers. Existing centralized IMEI blacklists suffer from synchronization delays, regional fragmentation, and susceptibility to database manipulation. This paper proposes a unified, global IMEI management architecture powered by a permissioned Proof-of-Authority (PoA) blockchain network shared between telecom carriers, law enforcement, and equipment manufacturers. Storing device status changes on an immutable ledger enables instant global IMEI blacklisting, preventing stolen devices from registering on participating mobile networks worldwide.",
  },
  {
    title:
      "Enhancing Vehicle Lifecycle Management Through Blockchain-Driven Predictive Maintenance and Federated Learning",
    authors:
      "Mritunjay Shall Peelam, Kunjan Shah, Vinay Chamola, and Biplab Sikdar",
    venue: "2024 IEEE GLOBECOM Workshops",
    year: 2024,
    citations: 1,
    tags: ["Conference", "Scopus Indexed"],
    details: "pp. 1–6",
    doi: "https://doi.org/10.1109/gcwkshp64532.2024.11100594",
    abstract:
      "Modern automotive fleets collect continuous sensor metrics capable of driving proactive maintenance and fault diagnosis. However, centralizing fleet data exposes proprietary manufacturer designs and vehicle owner privacy. Presented at the IEEE GLOBECOM Workshops, this paper designs a privacy-preserving framework integrating permissioned blockchain with Federated Learning (FL). Vehicle onboard diagnostics participate in decentralized FL model training to predict component degradation, while verified model update hashes and lifecycle milestones are immutably logged on a blockchain ledger.",
  },
  {
    title: "Smart Railway Obstruction Detection System using IoT and Computer Vision",
    authors:
      "Pravin Kumar, Mritunjay Shall Peelam, Ramakant Kumar, Sanjay Kumar, and Vinay Chamola",
    venue: "arXiv preprint",
    year: 2026,
    citations: 0,
    tags: ["Preprint"],
    details: "arXiv:2605.08246",
    doi: "https://arxiv.org/abs/2605.08246",
    abstract:
      "This preprint presents NETRA, a low-cost system that watches railway tracks and works offline on Raspberry Pi boards. Motion and ultrasonic sensors decide when to switch on a camera, a lightweight detector then looks for people, large animals and obstructions, and LoRa radio carries the alert to the train driver.",
  },
];

const TOP_SCHOLAR_VERIFY_URL =
  "https://scholarlyindex.com/verify?code=SI2026-R-533633AE-90D20B8D";
const SCHOLARLYINDEX_ID = "SI-533633aebdeebe6f";
const SCHOLARLYINDEX_PROFILE_URL = `https://scholarlyindex.com/scholar/${SCHOLARLYINDEX_ID}`;

const news = [
  {
    date: "Dec 28, 2026",
    text: "Recognized as a World Top 1% Scholar in Computer Science and Information Technology by ScholarlyIndex (2026 Official Edition).",
    badge: "New",
  },
  {
    date: "Aug 23, 2026",
    text: "Elevated to the grade of Senior Member, IEEE.",
  },
  {
    date: "May 17, 2026",
    text: "Recognized by Wiley for a Top Viewed Article 2025 in Expert Systems for “DemocracyGuard.”",
  },
  {
    date: "Mar 03, 2026",
    text: "Post-Doctoral Fellowship Offer — IIT (BHU), Varanasi.",
  },
  { date: "Jul 17, 2025", text: "Successfully completed Ph.D. defense." },
  {
    date: "Apr 19, 2025",
    text: "Outstanding Research Article Award at the BITS Pilani Doctoral Colloquium.",
  },
  {
    date: "Apr 15, 2025",
    text: "Recognized among the Top 10 Most-Cited Papers in IET Quantum Communication.",
  },
];

const travelPosts = [
  {
    title: "Badrinath",
    date: "November 24, 2025",
    image: "/media/badrinath.jpg",
    description:
      "बद्रीनाथ धाम की शांत यात्रा, हिमालय की दिव्यता और आस्था से भरे अनुभवों की एक छोटी झलक।",
    content: `बद्रीनाथ धाम की यात्रा हिमालय की शांति, आध्यात्मिक ऊर्जा और प्राकृतिक सौंदर्य से भरा एक अविस्मरणीय अनुभव है। यह यात्रा केवल एक धार्मिक सफर नहीं, बल्कि आस्था, इतिहास, प्रकृति और मानव धैर्य को करीब से महसूस करने का अवसर है। अलकनंदा नदी के किनारे बसे इस धाम तक पहुंचते हुए हर मोड़ पर पहाड़ों की गंभीरता, नदी की निरंतरता और यात्रियों की श्रद्धा साथ चलती है।

बद्रीनाथ धाम भगवान विष्णु को समर्पित भारत के सबसे पवित्र तीर्थों में से एक माना जाता है। यह चार धाम और उत्तराखंड के छोटे चार धाम यात्रा मार्ग का महत्वपूर्ण हिस्सा है। लोककथा के अनुसार भगवान विष्णु ने यहां गहन तपस्या की थी और माता लक्ष्मी ने उन्हें हिमालय की कठोर ठंड से बचाने के लिए बदरी वृक्ष का रूप धारण किया। इसी कथा से इस स्थान को बदरीनाथ या बदरिकाश्रम के नाम से जाना गया। आदि शंकराचार्य ने इस धाम को पुनः प्रतिष्ठित कर तीर्थ परंपरा में विशेष स्थान दिया, इसलिए यहां उत्तर और दक्षिण भारत की आध्यात्मिक परंपराएं भी एक साथ दिखाई देती हैं।

मंदिर समुद्र तल से लगभग 3,100 मीटर की ऊंचाई पर स्थित है और कठोर मौसम के कारण सामान्यतः वर्ष में लगभग छह महीने ही भक्तों के लिए खुला रहता है। मंदिर के सामने नर पर्वत, पीछे नीलकंठ की दिव्य चोटियां और पास में बहती अलकनंदा धाम के वातावरण को और भी अद्भुत बना देते हैं। इतिहास में इस क्षेत्र ने भूकंप, हिमस्खलन, भू-स्खलन और मौसम की कठिनाइयों को झेला है, फिर भी श्रद्धा की धारा कभी रुकी नहीं।

उत्तराखंड की आपदाओं, विशेषकर 2013 की बाढ़ और भूस्खलन की यादें इस पूरे हिमालयी क्षेत्र की संवेदनशीलता को समझाती हैं। उस समय कई तीर्थयात्री और स्थानीय लोग अलग-अलग स्थानों पर फंस गए थे और बड़े पैमाने पर बचाव कार्य चलाए गए। ऐसी घटनाएं हमें यह भी सिखाती हैं कि पहाड़ों की यात्रा में श्रद्धा के साथ सावधानी, मौसम की जानकारी, स्थानीय प्रशासन के निर्देश और प्रकृति के प्रति सम्मान बहुत जरूरी है।

आज बद्रीनाथ यात्रा केवल दर्शन तक सीमित नहीं रह गई है। बेहतर सड़क, यात्रा पंजीकरण, आपदा प्रबंधन, स्वास्थ्य सहायता और डिजिटल जानकारी के कारण यात्रियों को अधिक सुविधा मिलती है, लेकिन पहाड़ों की वास्तविकता वही है: यहां हर कदम विनम्रता मांगता है। यह यात्रा नोट इन्हीं अनुभवों, रास्तों, तस्वीरों और स्मृतियों को संजोने के लिए तैयार किया गया है, ताकि सफर की शुरुआत से दर्शन तक की अनुभूति एक जगह जीवित रहे।

बद्रीनाथ दर्शन के बाद माणा गांव की ओर जाना इस यात्रा का एक अलग ही सुंदर हिस्सा रहा। भारत-तिब्बत सीमा के पास बसा माणा गांव अपनी ऊंचाई, शांत हिमालयी घाटियों, पत्थर के घरों, बहती नदी और सरल पहाड़ी जीवन के कारण बहुत विशेष लगता है। यहां पहुंचकर ऐसा महसूस होता है कि यात्रा मंदिर के दर्शन से आगे बढ़कर हिमालय की संस्कृति, लोककथाओं और प्रकृति के और करीब चली गई है।

माणा गांव को अक्सर भारत के अंतिम गांव के रूप में जाना जाता है। गांव के आसपास व्यास गुफा, गणेश गुफा, भीम पुल और सरस्वती नदी से जुड़ी मान्यताएं इस स्थान को पौराणिक महत्व देती हैं। संकरी पगडंडियां, दूर तक फैली घाटी, बर्फ से चमकती चोटियां और ठंडी हवा मिलकर यहां के हर दृश्य को यादगार बना देते हैं। बद्रीनाथ यात्रा में माणा गांव का यह पड़ाव श्रद्धा के साथ-साथ हिमालयी जीवन की सादगी और गहराई को महसूस कराने वाला रहा।

## यात्रा एल्बम
• अलकनंदा के संग, बद्रीनाथ दर्शन तक

## यात्रा वीडियो
• माणा गांव की ओर, हिमालयी रास्तों के बीच`,
  },
  {
    title: "Kedarnath",
    date: "April 08, 2026",
    image: "/media/kedarnath.jpg",
    description:
      "केदारनाथ धाम की यात्रा, हिमालय की शांति और भगवान शिव की भक्ति से जुड़े सुंदर अनुभवों की झलक।",
    content: `केदारनाथ धाम की यात्रा हिमालय की ऊंचाइयों, आध्यात्मिक वातावरण और भगवान शिव की भक्ति से भरा एक विशेष अनुभव है। यह यात्रा नोट रास्तों, मौसम, दर्शन और यादगार पलों को संजोने के लिए तैयार किया गया है।`,
  },
  {
    title: "Chakarata",
    date: "April 09, 2026",
    image: "/media/chakarata.jpg",
    description:
      "चकराता की शांत वादियों, ठंडी हवाओं और पहाड़ी सौंदर्य से जुड़े यादगार अनुभवों की झलक।",
    content: `चकराता की यात्रा शांत पहाड़ों, ठंडी हवाओं और प्राकृतिक सुंदरता से भरा एक सुकून देने वाला अनुभव है। यह यात्रा नोट वहां के रास्तों, मौसम, दृश्यों और यादगार पलों को संजोने के लिए तैयार किया गया है।`,
  },
];



type CourseResource = {
  label: string;
  href?: string;
  detail?: string;
};

const dataStructuresResources: CourseResource[] = [
  { label: "Syllabus" },
  {
    label: "Unit 1",
    href: "/documents/data-structures-and-algorithms/unit-1.pdf",
    detail: "Read here - 47 pages",
  },
  { label: "Unit 2" },
  { label: "Unit 3" },
  { label: "Unit 4" },
  { label: "Unit 5" },
  { label: "Unit 6" },
  { label: "Question Paper" },
  { label: "Sample Questions" },
];

const courses = [
  {
    title: "Software Engineering",
    slug: "software-engineering",
    year: "2026",
    image: "/media/software-engineering.jpg",
    description:
      "SDLC, requirements, design, testing, maintenance, and teamwork for reliable software systems.",
    topics: ["Introduction", "Life Cycle Models", "Requirements", "Testing"],
  },
  {
    title: "Operating Systems",
    slug: "operating-systems",
    year: "2026",
    image: "/media/operating-systems.jpg",
    description:
      "Processes, memory, scheduling, synchronization, storage, and resource control.",
    topics: ["Processes", "Scheduling", "Memory", "File Systems"],
  },
  {
    title: "Data Structures and Algorithms",
    slug: "data-structures-and-algorithms",
    year: "2026",
    image: "/media/data-structures-algorithms-v2.webp",
    description:
      "Core data structures, algorithm design, complexity analysis, and efficient problem solving.",
    topics: ["Arrays", "Linked Lists", "Trees", "Algorithms"],
    resourcePage: "/teaching/data-structures-and-algorithms",
  },
  {
    title: "Computer Organization",
    slug: "computer-organization",
    year: "2026",
    image: "/media/computer-organization.jpg",
    description:
      "Digital logic, instruction execution, memory hierarchy, and processor design.",
    topics: ["Logic", "CPU", "Memory", "I/O"],
  },
];

const cvSections = {
  Education: [
    {
      period: "2022 — 2025",
      title: "Ph.D. in Electrical and Electronics Engineering",
      place: "Birla Institute of Technology and Science, Pilani",
      detail:
        "Design and Development of Blockchain-based Schemes for Enabling Intelligent Transportation Systems.",
    },
    {
      period: "2019 — 2021",
      title: "M.Tech. in Computer Science and Engineering",
      place:
        "University School of Information, Communication and Technology, New Delhi",
      detail: "Graduated with 87.60%.",
    },
    {
      period: "2008 — 2012",
      title: "B.Tech. in Computer Science and Engineering",
      place: "Institution of Electronics and Telecommunication Engineers",
      detail: "Graduated with a CGPA of 7.60/10.",
    },
    {
      period: "2008",
      title: "Class XII",
      place: "Guru Nanak Inter College, Mirzapur",
      detail: "BHSIEUP · 65.00%.",
    },
    {
      period: "2006",
      title: "Class X",
      place: "Sarvoday Public School, Pandari, Mirzapur",
      detail: "BHSIEUP · 67.50%.",
    },
  ],
  Experience: [
    {
      period: "2025 — Present",
      title: "Assistant Professor (Selection Grade) & Research Faculty",
      place: "UPES Dehradun",
      detail:
        "Teaching, research mentoring, curriculum development, and research in intelligent transportation and secure smart systems.",
    },
    {
      period: "2021 — 2022",
      title: "Assistant Professor",
      place: "Pranveer Singh Institute of Technology, Kanpur",
      detail:
        "Taught Java, C, C++, data structures, and core computing subjects.",
    },
    {
      period: "2012 — 2019",
      title: "Programming Language Trainer",
      place: "Tejas Engineers Academy, New Delhi",
      detail:
        "Trained students in C, C++, Java, and core computer science subjects.",
    },
    {
      period: "2012",
      title: "Java and Advanced Java Intern",
      place: "HCL CDC, New Delhi",
      detail:
        "Hands-on exposure to practical software development with Java technologies.",
    },
  ],
};

/** Page openings with the night-sea background, where the glass header turns clear. */
const SEA_HEADINGS =
  ".home-hero, .page-intro, .teaching-hero, .cv-hero, .header-bar, .daily-mantra-hero, .coming-soon, " +
  ".course-detail-hero, .filter-verse-header, .fc-hero, .vision-pen-page, .finger-counter-page, .pc-page, .msp-stage-page";

function Header({
  section,
  theme,
  onTheme,
  onSearch,
}: {
  section: SectionKey;
  theme: "light" | "dark";
  onTheme: () => void;
  onSearch: () => void;
}) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [overSea, setOverSea] = useState(true);

  useEffect(() => {
    const updateProgress = () => {
      const scrollable =
        document.documentElement.scrollHeight - window.innerHeight;
      setScrollProgress(
        scrollable > 0
          ? Math.min(100, (window.scrollY / scrollable) * 100)
          : 0,
      );
      const opening = document.querySelector(SEA_HEADINGS);
      setOverSea(!!opening && opening.getBoundingClientRect().bottom > 48);
    };

    const handleClickOutside = (e: MouseEvent) => {
      if (!(e.target as HTMLElement).closest(".more-wrap")) {
        setMoreOpen(false);
      }
    };

    updateProgress();
    window.addEventListener("scroll", updateProgress, { passive: true });
    window.addEventListener("resize", updateProgress);
    document.addEventListener("click", handleClickOutside);
    return () => {
      window.removeEventListener("scroll", updateProgress);
      window.removeEventListener("resize", updateProgress);
      document.removeEventListener("click", handleClickOutside);
    };
  }, [section]);

  return (
    <header className="site-header" data-over-sea={overSea}>
      <div
        className={`mobile-nav-backdrop ${mobileOpen ? "is-open" : ""}`}
        onClick={() => setMobileOpen(false)}
        aria-hidden="true"
      />
      <nav className="nav-pill" aria-label="Main navigation">
        <Link
          className={section === "home" ? "home-page-brand" : "desktop-page-brand"}
          href="/"
          aria-label="Dr. Mritunjay Shall Peelam Home"
        >
          <strong>Dr. Mritunjay</strong>&nbsp;Shall Peelam
          <small>
            Assistant Professor (Selection Grade)<i className="on-wide">, </i>
            <br className="on-narrow" />
            UPES Dehradun<i className="on-narrow"> · </i>
            <br className="on-wide" />
            Senior Member, IEEE
          </small>
        </Link>
        <Link className="mobile-page-brand" href="/" aria-label="Dr. Mritunjay Shall Peelam Home">
          <strong>Dr. Mritunjay</strong>&nbsp;Shall Peelam
          <small>
            Assistant Professor (Selection Grade)<i className="on-wide">, </i>
            <br className="on-narrow" />
            UPES Dehradun<i className="on-narrow"> · </i>
            <br className="on-wide" />
            Senior Member, IEEE
          </small>
        </Link>

        <div className={`nav-links ${mobileOpen ? "is-open" : ""}`}>
          <Link
            className={`nav-home-link ${section === "home" ? "active" : ""}`}
            href="/"
            title="Home"
            aria-label="Home"
            onClick={() => setMobileOpen(false)}
          >
            <Home size={19} aria-hidden="true" />
            <span className="nav-home-text">Home</span>
          </Link>
          {primaryNav.map((item) => (
            <Link
              key={item.key}
              className={
                section === item.key ||
                (item.key === "teaching" &&
                  section === "data-structures-and-algorithms")
                  ? "active"
                  : ""
              }
              href={item.href}
              onClick={() => setMobileOpen(false)}
            >
              {item.label}
            </Link>
          ))}
          <div
            className="more-wrap"
            onPointerEnter={(event) => event.pointerType === "mouse" && window.innerWidth > 900 && setMoreOpen(true)}
            onPointerLeave={(event) => event.pointerType === "mouse" && window.innerWidth > 900 && setMoreOpen(false)}
          >
            <button
              className={
                moreNav.some((item) => item.key === section) ? "active" : ""
              }
              onClick={(e) => {
                e.stopPropagation();
                setMoreOpen((value) => !value);
                // On a phone the list scrolls until More is at its top, so that the sub menu is in view.
                const wrap = e.currentTarget.parentElement;
                const list = wrap?.parentElement;
                if (!moreOpen && wrap && list && window.innerWidth <= 900) {
                  setTimeout(() => list.scrollTo({ top: wrap.offsetTop - 5 }), 60);
                }
              }}
              aria-expanded={moreOpen}
              aria-haspopup="menu"
            >
              More{" "}
              <span className="navbar-dropdown-arrow" aria-hidden="true">
                ▾
              </span>
            </button>
            {moreOpen && (
              <div className="more-menu" role="menu">
                <svg className="menu-ink" aria-hidden="true">
                  <linearGradient id="menu-ink" gradientUnits="userSpaceOnUse" x1="2" x2="22" y1="4" y2="20">
                    <stop /><stop offset=".5" /><stop offset="1" />
                  </linearGradient>
                </svg>
                {moreMenuGroups.map((group) => (
                  <div className="more-group" role="group" aria-label={group.title} key={group.title}>
                    <p aria-hidden="true">{group.logo && <NovaLogo size={22} />}{group.title}</p>
                    {group.items.map((item) => {
                      const MenuLink = item.newTab ? "a" : Link;
                      return (
                        <MenuLink
                          href={item.newTab ? sitePublicPath(item.href) : item.href}
                          key={item.key}
                          role="menuitem"
                          target={item.newTab ? "_blank" : undefined}
                          rel={item.newTab ? "noopener noreferrer" : undefined}
                          className={section === item.key ? "active" : ""}
                          onClick={(e) => {
                            e.stopPropagation();
                            setMoreOpen(false);
                            setMobileOpen(false);
                          }}
                        >
                          <item.icon size={18} aria-hidden="true" />
                          <span>{item.label}</span>
                        </MenuLink>
                      );
                    })}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="nav-actions">
          <button onClick={onSearch} aria-label="Search" className="search-button">
            <span>Search</span>
            <Search size={18} aria-hidden="true" />
          </button>
          <button
            onClick={onTheme}
            aria-label={`Switch to ${theme === "light" ? "dark" : "light"} mode`}
            className="theme-button"
          >
            {theme === "light" ? <Moon size={18} aria-hidden="true" /> : <Sun size={18} aria-hidden="true" />}
          </button>
          <button
            className="mobile-button"
            onClick={() => setMobileOpen((value) => !value)}
            aria-label="Toggle navigation"
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </nav>
      <div
        className="rainbow-progress"
        style={{ width: `${scrollProgress}%` }}
      />
    </header>
  );
}

function SectionTitle({
  children,
  count,
  eyebrow,
}: {
  children: React.ReactNode;
  count?: number;
  eyebrow?: string;
}) {
  return (
    <div className="section-heading">
      <div>
        {eyebrow && <p className="eyebrow">{eyebrow}</p>}
        <h2 className="section-title-with-badge">
          <span>{children}</span>
          {typeof count === "number" && (
            <span className="title-count-badge" aria-label={`${count} items`}>
              {count}
            </span>
          )}
        </h2>
      </div>
    </div>
  );
}

function generateBibTex(pub: Publication): string {
  const authorParts = pub.authors.split(/,| and /)[0].trim().split(" ");
  const firstAuthorLast = authorParts[authorParts.length - 1]?.toLowerCase() ?? "peelam";
  const firstWord = pub.title.split(" ")[0].toLowerCase().replace(/[^a-z0-9]/g, "");
  const citeKey = `${firstAuthorLast}${pub.year}${firstWord}`;
  const isJournal = pub.tags.some((t) => t.includes("Journal") || t.includes("Indexed"));
  const isPreprint = pub.tags.includes("Preprint");
  const entryType = isJournal ? "article" : isPreprint ? "misc" : "inproceedings";

  return `@${entryType}{${citeKey},
  title={${pub.title}},
  author={${pub.authors.replace(/, and |, /g, " and ")}},
  ${isJournal ? "journal" : isPreprint ? "howpublished" : "booktitle"}={${isPreprint ? pub.details : pub.venue}},
  year={${pub.year}},
  ${isPreprint ? `url={${pub.doi}}` : `doi={${pub.doi.replace("https://doi.org/", "")}}`}
}`;
}

/** Matched to Dr. Peelam by name with workplace or papers on December 29, 2026. */
const researcherIds = [
  { name: "ORCID", id: "0000-0002-8022-3815", href: "https://orcid.org/0000-0002-8022-3815", mark: <SiOrcid />, color: "#7fae1e" },
  { name: "Scopus Author ID", id: "57263897400", href: "https://www.scopus.com/authid/detail.uri?authorId=57263897400", mark: <SiScopus />, color: "#e9711c" },
  { name: "Vidwan ID", id: "415857", href: "https://vidwan.inflibnet.ac.in/profile/415857", mark: "Vi", color: "#0f7b8a" },
  { name: "Google Scholar", id: "MdGRPEIAAAAJ", href: "https://scholar.google.com/citations?user=MdGRPEIAAAAJ", mark: <SiGooglescholar />, color: "#3b78e7" },
  { name: "IEEE Xplore Author", id: "558499634350032", href: "https://ieeexplore.ieee.org/author/558499634350032", mark: <SiIeee />, color: "#00629b" },
  { name: "dblp", id: "378/9900", href: "https://dblp.org/pid/378/9900.html", mark: <SiDblp />, color: "#3a6ea5" },
  { name: "OpenAlex", id: "A5017615021", href: "https://openalex.org/A5017615021", mark: "OA", color: "#4b5563" },
  { name: "Frontiers Loop", id: "2725038", href: "https://loop.frontiersin.org/people/2725038/overview", mark: "Lo", color: "#8b3fc7" },
  { name: "ResearchGate", id: "Mritunjay-Shall-Peelam-2", href: "https://www.researchgate.net/profile/Mritunjay-Shall-Peelam-2", mark: <SiResearchgate />, color: "#00a08a" },
  { name: "ScholarlyIndex", id: SCHOLARLYINDEX_ID, href: SCHOLARLYINDEX_PROFILE_URL, mark: "SI", color: "#b7791f" },
];

/** motion.ts copies the ID when a data-copy button is pressed. */
function ResearcherIds() {
  return (
    <ul className="researcher-ids">
      {researcherIds.map(({ name, id, href, mark, color }) => (
        <li key={name} style={{ "--brand": color } as React.CSSProperties}>
          <span className="id-mark" aria-hidden="true">
            {mark}
          </span>
          <a href={href} target="_blank" rel="noreferrer">
            <span>
              {name} <ExternalLink size={13} aria-hidden="true" />
            </span>
            <strong>{id}</strong>
          </a>
          <button type="button" className="copy-id" data-copy={id} aria-label={`Copy ${name}: ${id}`}>
            <Copy size={15} aria-hidden="true" /> <span>Copy</span>
          </button>
        </li>
      ))}
    </ul>
  );
}

/** The counts below it refresh from the newest Google Scholar reading. */
function LiveNote() {
  return (
    <p className="live-note">
      <span className="firebase-live-dot" aria-hidden="true" /> Live citations from Google Scholar
    </p>
  );
}

function PublicationCard({
  publication,
  index,
  open,
  onToggle,
  compact = false,
  liveCitation,
}: {
  publication: Publication;
  index: number;
  open: boolean;
  onToggle: () => void;
  compact?: boolean;
  liveCitation?: number;
}) {
  const [showBib, setShowBib] = useState(false);
  const [copiedBib, setCopiedBib] = useState(false);

  useEffect(() => {
    if (open) {
      setShowBib(false);
    }
  }, [open]);

  const handleToggleAbs = () => {
    if (showBib) setShowBib(false);
    onToggle();
  };

  const handleToggleBib = () => {
    if (open) onToggle();
    setShowBib((v) => !v);
  };

  const citationsCount = liveCitation ?? publication.citations;
  const scholarPaperUrl = getScholarPaperUrl(publication.title);
  const bibtex = generateBibTex(publication);

  const copyBib = (e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      void navigator.clipboard.writeText(bibtex);
    } catch {}
    setCopiedBib(true);
    setTimeout(() => setCopiedBib(false), 2000);
  };

  return (
    <article className={`publication-card ${compact ? "compact" : ""}`}>
      <span className="publication-number">{index + 1}</span>
      <div className="publication-body">
        <h3>
          <a href={publication.doi} target="_blank" rel="noreferrer">
            {publication.title}
          </a>
        </h3>
        <p className="authors">
          {publication.authors.split("Mritunjay Shall Peelam").map((part, i, arr) => (
            <span key={`${part}-${i}`}>
              {part}
              {i < arr.length - 1 && <strong className="author-highlight">Mritunjay Shall Peelam</strong>}
            </span>
          ))}
        </p>
        <p className="pub-venue">
          <cite>{publication.venue}</cite>, {publication.details}, {publication.year}
        </p>
        <ul className="pub-attributes-row" aria-label="Journal details">
          {publication.tags.map((tag) => (
            <li key={tag} className="attribute-pill">
              {tag}
            </li>
          ))}
        </ul>
        <div className="pub-actions-row">
          <button
            type="button"
            onClick={handleToggleAbs}
            className={`action-pill ${open && !showBib ? "active" : ""}`}
            aria-expanded={open && !showBib}
          >
            Abstract
          </button>
          <button
            type="button"
            onClick={handleToggleBib}
            className={`action-pill ${showBib ? "active" : ""}`}
            aria-expanded={showBib}
          >
            BibTeX
          </button>
          <a href={publication.doi} target="_blank" rel="noreferrer" className="action-pill">
            {publication.tags.includes("Preprint") ? "arXiv" : "DOI"} <ExternalLink size={12} aria-hidden="true" />
          </a>
        </div>

        {/* Expandable Abstract Box (Mutually Exclusive) */}
        {open && !showBib && (
          <div className="abstract-box">
            <p className="abstract">{publication.abstract}</p>
          </div>
        )}

        {/* Expandable BibTeX Box (Mutually Exclusive) */}
        {showBib && !open && (
          <div className="bibtex-box">
            <div className="bibtex-header">
              <span>BibTeX Citation</span>
              <button type="button" onClick={copyBib} className="copy-bib-btn">
                {copiedBib ? "Copied!" : "Copy BibTeX"}
              </button>
            </div>
            <pre>{bibtex}</pre>
          </div>
        )}
      </div>
      <a
        className="citation-tag"
        href={scholarPaperUrl}
        target="_blank"
        rel="noreferrer"
        title="View this paper and its citations on Google Scholar"
      >
        <AnimatedCount value={citationsCount} />
        <small>
          <span className="firebase-live-dot" aria-hidden="true" />
          {citationsCount === 1 ? "citation" : "citations"}
        </small>
      </a>
    </article>
  );
}

/** Shows the real number at once; motion.ts counts it up when it scrolls into view. */
function AnimatedCount({
  value,
  className = "",
}: {
  value: number;
  className?: string;
}) {
  return (
    <span className={`animated-count ${className}`} data-count={value}>
      {value.toLocaleString("en-US")}
    </span>
  );
}

let newestScholar: ScholarSnapshot = scholarSnapshot;

/** The newest Google Scholar reading. It starts from the one saved in the site and refreshes while a page is open. */
function useScholar(): ScholarSnapshot {
  const [snapshot, setSnapshot] = useState<ScholarSnapshot>(newestScholar);
  useEffect(
    () =>
      subscribeScholarSnapshot(newestScholar, (next) => {
        newestScholar = next;
        setSnapshot(next);
      }),
    [],
  );
  return snapshot;
}

const READ_AT = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hourCycle: "h12",
  timeZone: "Asia/Kolkata",
});

/** For example "31 Dec 2026, 08:11:25 AM IST". */
function readAt(time: string) {
  return `${READ_AT.format(new Date(time)).replace(/\s*([ap])\.?m\.?$/i, (_, half: string) => ` ${half.toUpperCase()}M`)} IST`;
}

function SiteFooter({ krishna, ramayan }: { krishna: boolean; ramayan: boolean }) {
  const [visitorTotal, setVisitorTotal] = useState<number>(35510);
  const scholar = useScholar();

  useEffect(
    () => subscribeVisitorCounter({ onTotal: (total) => setVisitorTotal(total) }),
    [],
  );

  const profiles = [
    {
      label: "Google Scholar",
      href: "https://scholar.google.com/citations?user=MdGRPEIAAAAJ",
      icon: SiGooglescholar,
    },
    {
      label: "ORCID",
      href: "https://orcid.org/0000-0002-8022-3815",
      icon: SiOrcid,
    },
    {
      label: "ScholarlyIndex",
      href: SCHOLARLYINDEX_PROFILE_URL,
      icon: Award,
    },
    {
      label: "WhatsApp",
      href: "https://wa.me/918745080986",
      icon: SiWhatsapp,
    },
    {
      label: "LinkedIn",
      href: "https://www.linkedin.com/in/mritunjay-shall-peelam",
      icon: FaLinkedinIn,
    },
    {
      label: "YouTube",
      href: "https://youtube.com/@msptutorial7884",
      icon: SiYoutube,
    },
  ];

  const record = [
    ["Citations", scholar.total_citations],
    ["h-index", scholar.h_index],
    ["i10-index", scholar.i10_index],
    ["Site visitors", visitorTotal],
  ] as const;

  return (
    <SeaFooter krishna={krishna} ramayan={ramayan}>
      <div className="footer-columns">
        <section className="footer-about" aria-label="Contact">
          <h2>Dr. Mritunjay Shall Peelam</h2>
          <p>
            Assistant Professor (Selection Grade) & Research Faculty
            <br />
            UPES Dehradun, Uttarakhand, India
          </p>
          <p>
            The best way to reach me is via email:
            <br />
            <a href="mailto:mritunjay.peelam@ddn.upes.ac.in">mritunjay.peelam@ddn.upes.ac.in</a>
          </p>
          <a
            className="footer-cv"
            href={sitePublicPath("/documents/Dr-Mritunjay-resume.pdf")}
            target="_blank"
            rel="noreferrer"
          >
            <FileText size={16} aria-hidden="true" /> View CV
          </a>
        </section>
        <nav aria-label="Footer">
          <h3>Pages</h3>
          <ul>
            {[...primaryNav, { label: "Awards & FDP", href: "/award-fdp", key: "award-fdp" }, { label: "News", href: "/news", key: "news" }].map(
              (item) => (
                <li key={item.key}>
                  <Link href={item.href}>{item.label}</Link>
                </li>
              ),
            )}
          </ul>
        </nav>
        <section aria-label="Research and social profiles">
          <h3>Profiles</h3>
          <ul>
            {profiles.map(({ label, href, icon: Icon }) => (
              <li key={label}>
                <a href={href} target="_blank" rel="noreferrer">
                  <Icon aria-hidden="true" /> {label}
                </a>
              </li>
            ))}
          </ul>
        </section>
        <section aria-label="Research record">
          <h3>Research record</h3>
          <dl>
            {record.map(([label, value]) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>
                  <AnimatedCount value={value} />
                </dd>
              </div>
            ))}
          </dl>
        </section>
      </div>
    </SeaFooter>
  );
}

function getCitationCount(title: string, papers: ScholarPaperMetric[], fallback: number): number {
  const wanted = normalizeScholarTitle(title);
  const counts = papers
    .filter((paper) => normalizeScholarTitle(paper.title) === wanted)
    .map((paper) => paper.citations);
  return counts.length ? Math.max(...counts) : fallback;
}

function chartPapers(scholarPapers: ScholarPaperMetric[]) {
  return publications.map((publication) => ({
    title: publication.title,
    authors: publication.authors,
    year: publication.year,
    citations: getCitationCount(publication.title, scholarPapers, publication.citations),
    quartile: getQuartileRank(publication.tags),
  }));
}

/** One reading per day, ending with the newest. */
function citationReadings({ history, total_citations, fetched_at }: ScholarSnapshot) {
  const saved = history ?? scholarSnapshot.history;
  const today = fetched_at.slice(0, 10);
  return [...saved.filter((reading) => reading.date < today), { date: today, citations: total_citations }];
}

const selectedPublications = [...publications]
  .sort((a, b) => b.year - a.year)
  .slice(0, 6);

function HomePage() {
  const [opened, setOpened] = useState<number | null>(null);
  const scholar = useScholar();

  const papers = chartPapers(scholar.papers);
  return (
    <>
      <section className="home-hero">
        <SeaCanvas kind="hero" />
        <div className="home-hero-inner">
          <div className="home-hero-text">
            <div className="name-block">
              <h1>
                <span className="name-light">Dr. Mritunjay Shall Peelam</span>
              </h1>
              <p>
                <span>Assistant Professor (Selection Grade)</span> <span>Senior Member, IEEE</span>
              </p>
              <p>
                <a href="#recognition">World Top 1% Scholar, ScholarlyIndex 2026</a>{" "}
                <a href="https://www.upes.ac.in/">UPES Dehradun</a>
              </p>
            </div>
            <ul className="home-credentials">
              <li>
                Ph.D. from <a href="https://www.bits-pilani.ac.in/">BITS Pilani, Pilani Campus</a>
              </li>
              <li>
                M.Tech. from <a href="https://www.ipu.ac.in/">USICT, New Delhi</a>
              </li>
            </ul>
            <p className="home-intro">
              I work on blockchain, IoT, Edge AI, federated learning, and multimodal
              machine learning, with a focus on secure and intelligent
              transportation systems.
            </p>
            <div className="home-actions">
              <a
                className="home-button is-main"
                href={sitePublicPath("/documents/Dr-Mritunjay-resume.pdf")}
                download="Dr-Mritunjay-Shall-Peelam-Resume.pdf"
              >
                <Download size={17} aria-hidden="true" /> Download CV
              </a>
              <a
                className="home-button"
                href="https://scholar.google.com/citations?user=MdGRPEIAAAAJ"
                target="_blank"
                rel="noreferrer"
              >
                <SiGooglescholar aria-hidden="true" /> Google Scholar
              </a>
              <a
                className="home-button"
                href="https://www.linkedin.com/in/mritunjay-shall-peelam"
                target="_blank"
                rel="noreferrer"
              >
                <FaLinkedinIn aria-hidden="true" /> LinkedIn
              </a>
              <a className="home-button" href="mailto:mritunjay.peelam@ddn.upes.ac.in">
                <Mail size={17} aria-hidden="true" /> Email
              </a>
            </div>
          </div>
          <Portrait listens />
        <dl className="home-metrics" aria-label="Google Scholar metrics">
          {[
            { label: "Citations", value: scholar.total_citations, since: scholar.since?.total_citations },
            { label: "h-index", value: scholar.h_index, since: scholar.since?.h_index },
            { label: "i10-index", value: scholar.i10_index, since: scholar.since?.i10_index },
            { label: "Publications", value: scholar.papers.length },
          ].map(({ label, value, since }) => (
            <div key={label}>
              <dt>
                {label}
                <small>
                  {label === "Publications"
                    ? `${publications.filter(isFirstAuthor).length} as first author`
                    : since !== undefined && `${since.toLocaleString("en-US")} since ${scholar.since?.year}`}
                </small>
              </dt>
              <dd>
                <AnimatedCount value={value} />
              </dd>
            </div>
          ))}
        </dl>
        <p className="metrics-read">
          <span className="firebase-live-dot" aria-hidden="true" />
          Read from Google Scholar on {readAt(scholar.fetched_at)}
        </p>
        </div>
      </section>

      <div className="home-section home-pair">
        <section className="home-about">
          <h2>About</h2>
          <div className="copy">
            <p>
              I am currently an Assistant Professor (Selection Grade) and Research
              Faculty at <a href="https://www.upes.ac.in/">UPES Dehradun, Uttarakhand</a>.
              I am recognised as a World Top 1% Scholar in Computer Science and
              Information Technology by{" "}
              <a href={TOP_SCHOLAR_VERIFY_URL}>ScholarlyIndex (2026 Official Edition)</a>.
              Previously, I worked as an Assistant Professor at Pranveer Singh
              Institute of Technology (PSIT), Kanpur, and as a Programming Language
              Trainer at Tejas Engineers Academy, New Delhi, where I trained
              students in core computer science subjects.
            </p>
            <p>
              I completed my Ph.D. from{" "}
              <a href="https://www.bits-pilani.ac.in/">BITS Pilani</a>. My research
              focuses on blockchain-based solutions for intelligent transportation
              systems, integrating Blockchain, Internet of Things (IoT), Edge AI,
              Federated Learning, and Multimodal Machine Learning. I am particularly
              interested in secure, scalable, and intelligent systems for
              transportation and smart environments.
            </p>
            <p>
              I have published research articles in IEEE Internet of Things Journal,
              IEEE Transactions on Intelligent Transportation Systems, IEEE
              Transactions on Consumer Electronics, IEEE Access, Wiley, and Elsevier,
              and presented work at international venues including IEEE GLOBECOM.
            </p>
          </div>
        </section>
        <section className="home-news">
          <SectionTitle>News</SectionTitle>
          <div className="news-table">
            {news.map((item) => (
              <div className={`news-row ${item.badge ? "is-new" : ""}`} key={`${item.date}-${item.text}`}>
                <time>
                  {item.date}
                  {item.badge && <span className="new-badge">{item.badge}</span>}
                </time>
                <p>{item.text}</p>
              </div>
            ))}
          </div>
          <Link className="text-link" href="/news">
            View all news <ChevronRight size={16} />
          </Link>
        </section>
      </div>

      <section className="home-section home-recognition" id="recognition">
        <a
          className="certificate"
          href={TOP_SCHOLAR_VERIFY_URL}
          target="_blank"
          rel="noreferrer"
          data-tilt=""
        >
          <img
            src={sitePublicPath("/media/scholarlyindex-top-1-certificate.webp")}
            alt="ScholarlyIndex certificate: Mritunjay Shall Peelam, World Top 1% Scholar, Computer Science and Information Technology, 2026 Official Edition"
            width={1834}
            height={1269}
          />
        </a>
        <div className="recognition-text">
          <h2>World Top 1% Scholar</h2>
          <p>
            Computer Science and Information Technology, ScholarlyIndex 2026
            Official Edition. Issued on December 28, 2026.
          </p>
          <div className="recognition-links">
          <a
            className="home-button"
            href={TOP_SCHOLAR_VERIFY_URL}
            target="_blank"
            rel="noreferrer"
          >
            <ShieldCheck size={17} aria-hidden="true" /> Verify this certificate
          </a>
          <a className="home-button" href={SCHOLARLYINDEX_PROFILE_URL} target="_blank" rel="noreferrer">
            <Award size={17} aria-hidden="true" /> ScholarlyIndex profile
          </a>
          </div>
          <p className="recognition-note">
            The certificate uses ScholarlyIndex data up to December 31, 2025, so
            its figures differ from the Google Scholar numbers above.
          </p>
        </div>
      </section>

      <section className="home-section">
        <SectionTitle>Selected Publications</SectionTitle>
        <LiveNote />
        <div className="publication-list">
          {selectedPublications.map((publication, index) => (
            <PublicationCard
              compact
              key={publication.title}
              publication={publication}
              index={index}
              open={opened === index}
              onToggle={() => setOpened(opened === index ? null : index)}
              liveCitation={getCitationCount(publication.title, scholar.papers, publication.citations)}
            />
          ))}
        </div>
        <Link className="text-link" href="/publications">
          View all {publications.length} publications <ChevronRight size={16} />
        </Link>
      </section>

      <section className="home-section night-band" id="research-graphs">
        <SectionTitle>Research in Numbers</SectionTitle>
        <div className="chart-grid-layout">
          <CitationGrowth readings={citationReadings(scholar)} />
          <CitationsPerYear years={scholar.citations_per_year ?? scholarSnapshot.citations_per_year} total={scholar.total_citations} />
          <PapersPerYear papers={scholar.papers} />
          <CoauthorNetwork papers={papers} />
        </div>
        <h2 className="night-heading">Most Cited Papers</h2>
        <div className="chart-grid-layout">
          <MostCitedChart papers={papers} linkFor={getScholarPaperUrl} />
          <CitationShare papers={papers} total={scholar.total_citations} />
          <CitationRate papers={papers} />
          <PaperTimeline papers={papers} />
        </div>
      </section>

      <section className="home-section">
        <SectionTitle>Latest Updates</SectionTitle>
        <div className="updates-grid">
          <Link href="/award-fdp" className="update-card">
            <div className="update-card-header">
              <span className="update-category-tag tag-award">Recognition</span>
              <time className="update-date">Dec 28, 2026</time>
            </div>
            <strong>World Top 1% Scholar</strong>
            <p className="update-description">Recognized by ScholarlyIndex (2026 Official Edition) in Computer Science and Information Technology.</p>
            <span className="update-card-footer">View Achievement <ChevronRight size={14} /></span>
          </Link>
          <Link href="/award-fdp" className="update-card">
            <div className="update-card-header">
              <span className="update-category-tag tag-membership">Professional Honor</span>
              <time className="update-date">Aug 23, 2026</time>
            </div>
            <strong>Senior Member, IEEE</strong>
            <p className="update-description">Elevated to IEEE Senior Member grade in recognition of significant professional experience and contributions to engineering and research.</p>
            <span className="update-card-footer">View Achievement <ChevronRight size={14} /></span>
          </Link>
          <Link href="/award-fdp" className="update-card">
            <div className="update-card-header">
              <span className="update-category-tag tag-award">Award</span>
              <time className="update-date">May 17, 2026</time>
            </div>
            <strong>Wiley Top Viewed Article 2025</strong>
            <p className="update-description">Recognized by Wiley for top-cited research article on DemocracyGuard in Expert Systems.</p>
            <span className="update-card-footer">Read Announcement <ChevronRight size={14} /></span>
          </Link>
          <Link href="/teaching" className="update-card">
            <div className="update-card-header">
              <span className="update-category-tag tag-teaching">Teaching</span>
              <time className="update-date">May 08, 2026</time>
            </div>
            <strong>Operating System Interview Questions</strong>
            <p className="update-description">Curated study notes & practice questions for Operating Systems interview preparation.</p>
            <span className="update-card-footer">View Materials <ChevronRight size={14} /></span>
          </Link>
          <Link href="/news" className="update-card">
            <div className="update-card-header">
              <span className="update-category-tag tag-fellowship">Fellowship</span>
              <time className="update-date">Mar 03, 2026</time>
            </div>
            <strong>Post-Doctoral Offer — IIT (BHU) Varanasi</strong>
            <p className="update-description">Awarded Post-Doctoral Research Fellowship at IIT (BHU), Varanasi.</p>
            <span className="update-card-footer">View Details <ChevronRight size={14} /></span>
          </Link>
          <Link href="/publications" className="update-card">
            <div className="update-card-header">
              <span className="update-category-tag tag-research">Research</span>
              <time className="update-date">Apr 15, 2025</time>
            </div>
            <strong>Top 10 Most-Cited Paper Recognition</strong>
            <p className="update-description">Recognized among the Top 10 Most-Cited Papers in IET Quantum Communication.</p>
            <span className="update-card-footer">Explore Paper <ChevronRight size={14} /></span>
          </Link>
        </div>
      </section>

      <section className="home-section" id="researcher-ids">
        <SectionTitle>Researcher IDs</SectionTitle>
        <ResearcherIds />
      </section>
    </>
  );
}

function getQuartileRank(tags: string[]): number {
  for (const tag of tags) {
    if (tag.includes("Q1")) return 1;
    if (tag.includes("Q2")) return 2;
    if (tag.includes("Q3")) return 3;
    if (tag.includes("Q4")) return 4;
  }
  return 5;
}

function getImpactFactor(tags: string[]): number {
  for (const tag of tags) {
    const match = tag.match(/Impact Factor:\s*([\d.]+)/i);
    if (match) return parseFloat(match[1]);
  }
  return 0;
}

const isFirstAuthor = (publication: Publication) => publication.authors.startsWith("Mritunjay Shall Peelam");

const sortOptions = [
  { key: "year-desc", label: "Year" },
  { key: "impact-desc", label: "Impact factor" },
  { key: "quartile", label: "Quartile" },
  { key: "first-author", label: "First author" },
  { key: "citations-desc", label: "Citations" },
];

const publicationYears = [...new Set(publications.map((publication) => publication.year))].sort((a, b) => b - a);

function PublicationsPage() {
  const [opened, setOpened] = useState<number | null>(null);
  const [query, setQuery] = useState("");
  const [year, setYear] = useState("all");
  const [sortBy, setSortBy] = useState("year-desc");
  const scholar = useScholar();

  const filteredAndSorted = useMemo(() => {
    let list = publications.filter((publication) => {
      const matchesText =
        `${publication.title} ${publication.authors} ${publication.venue}`
          .toLowerCase()
          .includes(query.toLowerCase());
      return matchesText && (year === "all" || publication.year === Number(year));
    });

    if (sortBy === "quartile") {
      list = [...list].sort((a, b) => getQuartileRank(a.tags) - getQuartileRank(b.tags));
    } else if (sortBy === "year-desc") {
      list = [...list].sort((a, b) => b.year - a.year);
    } else if (sortBy === "year-asc") {
      list = [...list].sort((a, b) => a.year - b.year);
    } else if (sortBy === "impact-desc") {
      list = [...list].sort((a, b) => getImpactFactor(b.tags) - getImpactFactor(a.tags));
    } else if (sortBy === "first-author") {
      list = [...list].sort((a, b) => Number(isFirstAuthor(b)) - Number(isFirstAuthor(a)) || b.year - a.year);
    } else if (sortBy === "citations-desc") {
      list = [...list].sort((a, b) => {
        const citA = getCitationCount(a.title, scholar.papers, a.citations);
        const citB = getCitationCount(b.title, scholar.papers, b.citations);
        return citB - citA;
      });
    }

    return list;
  }, [query, year, sortBy, scholar.papers]);

  // Year, quartile and first author give the list headings; the other orders run straight through.
  const groupOf: ((publication: Publication) => string) | null = sortBy.startsWith("year")
    ? (publication) => String(publication.year)
    : sortBy === "quartile"
      ? (publication) => (getQuartileRank(publication.tags) < 5 ? `Q${getQuartileRank(publication.tags)}` : "Other")
      : sortBy === "first-author"
        ? (publication) => (isFirstAuthor(publication) ? "First author" : "Co-author")
        : null;
  const groups: { label?: string; list: Publication[] }[] = groupOf
    ? [...new Set(filteredAndSorted.map(groupOf))].map((label) => ({
        label,
        list: filteredAndSorted.filter((publication) => groupOf(publication) === label),
      }))
    : [{ list: filteredAndSorted }];

  return (
    <section className="page-section">
      <PageIntro
        eyebrow="Research record"
        title="Publications"
        count={publications.length}
        description={`Journal articles, conference papers and one preprint, with citation counts from Google Scholar.`}
      />
      <div className="publication-toolbar">
        <label className="filter-input">
          <Search size={17} />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search publications"
            aria-label="Search publications"
          />
        </label>
        <div className="year-filter" role="group" aria-label="Filter by year">
          {["all", ...publicationYears].map((value) => (
            <button
              type="button"
              key={value}
              aria-pressed={year === String(value)}
              onClick={() => setYear(String(value))}
            >
              {value === "all" ? "All years" : value}
            </button>
          ))}
        </div>
        <div className="sort-options" role="group" aria-label="Sort publications">
          <span aria-hidden="true">Sort by</span>
          {sortOptions.map(({ key, label }) => {
            const pressed = sortBy === key || (key === "year-desc" && sortBy === "year-asc");
            return (
              <button
                type="button"
                key={key}
                aria-pressed={pressed}
                onClick={() => setSortBy(key === "year-desc" && sortBy === "year-desc" ? "year-asc" : key)}
              >
                {label}
                {key === "year-desc" && pressed && (
                  <i aria-label={sortBy === "year-asc" ? "oldest first" : "newest first"}>{sortBy === "year-asc" ? "↑" : "↓"}</i>
                )}
              </button>
            );
          })}
        </div>
        <LiveNote />
        <span className="result-count" role="status">
          Showing {filteredAndSorted.length} of {publications.length}
        </span>
      </div>
      {groups.map((group) => (
        <section className={`publication-group ${group.label ? "" : "is-flat"}`} key={group.label ?? "all"}>
          {group.label && (
            <h2>
              {group.label}
              <span>{group.list.length === 1 ? "1 paper" : `${group.list.length} papers`}</span>
            </h2>
          )}
          <div className="publication-list">
            {group.list.map((publication) => {
              const originalIndex = publications.indexOf(publication);
              return (
                <PublicationCard
                  key={publication.title}
                  publication={publication}
                  index={filteredAndSorted.indexOf(publication)}
                  open={opened === originalIndex}
                  onToggle={() => setOpened(opened === originalIndex ? null : originalIndex)}
                  liveCitation={getCitationCount(publication.title, scholar.papers, publication.citations)}
                />
              );
            })}
          </div>
        </section>
      ))}
      {filteredAndSorted.length === 0 && (
        <p className="publication-empty">No publication matches this search. Try another word or choose All years.</p>
      )}
      <div className="night-band publication-charts">
      <div className="chart-grid-layout">
        <HIndexChart papers={scholar.papers} hIndex={scholar.h_index} />
        <QuartileChart papers={chartPapers(scholar.papers)} />
      </div>
      </div>
    </section>
  );
}

function PageIntro({
  eyebrow,
  title,
  description,
  count,
  sortElement,
}: {
  eyebrow: string;
  title: string;
  description: string;
  count?: number;
  sortElement?: React.ReactNode;
}) {
  return (
    <div className="page-intro">
      <SeaBanner />
      <p className="eyebrow">{eyebrow}</p>
      <div className="title-header-row">
        <h1 className="page-intro-title">{title}</h1>
        {typeof count === "number" && (
          <span className="title-count-badge" title={`Total ${count} Publications`} aria-label={`${count} items`}>
            {count}
          </span>
        )}
        {sortElement}
      </div>
      {description && <p>{description}</p>}
    </div>
  );
}

const travelQuotes = [
  "Take only memories, leave only footprints, and keep walking toward wonder.",
  "Every journey writes a quiet poem in the language of mountains, rain, and light.",
  "Travel slows the heart enough to notice how beautiful the world already is.",
  "Roads do not only lead to places; they lead us back to ourselves.",
];

function TypewriterQuote() {
  const [quoteIndex, setQuoteIndex] = useState(0);
  const [charIndex, setCharIndex] = useState(0);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    const currentQuote = travelQuotes[quoteIndex];
    let timer: NodeJS.Timeout;

    if (!isDeleting) {
      if (charIndex < currentQuote.length) {
        timer = setTimeout(() => setCharIndex((c) => c + 1), 45);
      } else {
        timer = setTimeout(() => setIsDeleting(true), 2800);
      }
    } else {
      if (charIndex > 0) {
        timer = setTimeout(() => setCharIndex((c) => c - 1), 25);
      } else {
        setIsDeleting(false);
        setQuoteIndex((q) => (q + 1) % travelQuotes.length);
      }
    }

    return () => clearTimeout(timer);
  }, [charIndex, isDeleting, quoteIndex]);

  return (
    <div className="travel-quote-wrap">
      <p className="travel-kicker">Nature Notes</p>
      <p className="travel-typed-quote">
        "{travelQuotes[quoteIndex].slice(0, charIndex)}"
        <span className="typing-cursor">|</span>
      </p>
    </div>
  );
}

function BlogPage() {
  const [selectedPost, setSelectedPost] = useState<(typeof travelPosts)[0] | null>(null);

  return (
    <section className="page-section">
      <div className="projects travel-blog-grid">
        <div className="header-bar">
          <SeaBanner />
          <h1>Travel Blog</h1>
          <TypewriterQuote />
        </div>
        <div className="row row-cols-1 row-cols-sm-2 row-cols-lg-4 compact-travel-row">
          {travelPosts.map((post) => (
            <div className="col mb-4" key={post.title}>
              <div
                className="card h-100 hoverable"
                onClick={() => setSelectedPost(post)}
                style={{ cursor: "pointer" }}
              >
                <figure>
                  <picture>
                    <img
                      src={sitePublicPath(post.image)}
                      className="card-img-top"
                      alt={post.title}
                      loading="eager"
                    />
                  </picture>
                </figure>
                <div className="card-body">
                  <h2 className="card-title">{post.title}</h2>
                  <p className="card-text">{post.description}</p>
                  <p className="post-meta mb-0">{post.date}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Interactive Travel Story Reader Modal */}
      {selectedPost && (
        <div
          className="blog-modal-backdrop"
          onClick={() => setSelectedPost(null)}
        >
          <div
            className="blog-modal-content"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              className="blog-modal-close"
              onClick={() => setSelectedPost(null)}
            >
              <X size={18} />
            </button>
            <div style={{ marginBottom: "16px" }}>
              <span className="venue-chip" style={{ marginRight: "8px" }}>
                Himalayan Journal
              </span>
              <span className="year-chip">{selectedPost.date}</span>
            </div>
            <h2 style={{ fontSize: "1.6rem", marginBottom: "14px", fontWeight: 800 }}>
              {selectedPost.title}
            </h2>
            <img
              src={sitePublicPath(selectedPost.image)}
              alt={selectedPost.title}
              style={{
                width: "100%",
                maxHeight: "380px",
                objectFit: "cover",
                borderRadius: "16px",
                marginBottom: "20px",
              }}
            />
            <div
              style={{
                fontSize: "0.95rem",
                lineHeight: "1.75",
                whiteSpace: "pre-line",
                color: "var(--text)",
              }}
            >
              {selectedPost.content}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

function TeachingPage() {
  return (
    <section className="page-section">
      <div className="teaching-hero">
        <SeaBanner />
        <p className="eyebrow">Learning studio</p>
        <h1>MSP Tutorial</h1>
        <strong>Dr. Mritunjay Shall Peelam</strong>
        <p>
          Education is where curiosity becomes discipline, and discipline
          becomes transformation.
        </p>
      </div>
      <div className="course-grid">
        {courses.map((course) => {
          const cardContent = (
            <>
              <img src={sitePublicPath(course.image)} alt="" />
              <div>
                <span className="course-year">{course.year}</span>
                <h2>{course.title}</h2>
                <p>{course.description}</p>
                <div className="topic-row">
                  {course.topics.map((topic) => (
                    <span key={topic}>{topic}</span>
                  ))}
                </div>
                <span className="text-link">
                  {course.resourcePage ? "Open course" : "Course resources"}{" "}
                  <ChevronRight size={15} />
                </span>
              </div>
            </>
          );

          return course.resourcePage ? (
            <Link
              className="course-card course-card-link"
              href={course.resourcePage}
              id={course.slug}
              key={course.title}
            >
              {cardContent}
            </Link>
          ) : (
            <article className="course-card" id={course.slug} key={course.title}>
              {cardContent}
            </article>
          );
        })}
      </div>
    </section>
  );
}

function DataStructuresCoursePage() {
  const [activeResource, setActiveResource] = useState<CourseResource | null>(
    null,
  );

  return (
    <section className="page-section course-detail-page">
      <Link className="course-page-back" href="/teaching">
        <ArrowLeft size={16} aria-hidden="true" /> Back to Teaching
      </Link>

      <div className="course-detail-hero">
        <SeaBanner />
        <img
          src={sitePublicPath("/media/data-structures-algorithms-v2.webp")}
          alt="Arrays, linked nodes, a binary tree, and a graph"
          width={880}
          height={1320}
          fetchPriority="high"
        />
        <div>
          <span className="course-year">2026 course</span>
          <p className="eyebrow">MSP Tutorial</p>
          <h1>Data Structures and Algorithms</h1>
          <p>
            Core data structures, algorithm design, complexity analysis, and
            efficient problem solving.
          </p>
          <div className="topic-row">
            {["Arrays", "Linked Lists", "Trees", "Graphs", "Algorithms"].map(
              (topic) => (
                <span key={topic}>{topic}</span>
              ),
            )}
          </div>
        </div>
      </div>

      <div className="course-resource-menu course-resource-page-menu">
        <div className="course-resource-heading">
          <BookOpen size={20} aria-hidden="true" />
          <div>
            <strong>Course resources</strong>
            <span>Select an available learning resource</span>
          </div>
        </div>
        <div className="course-resource-list">
          {dataStructuresResources.map((resource) =>
            resource.href ? (
              <button
                type="button"
                className={`course-resource-item is-available${
                  activeResource?.href === resource.href ? " is-active" : ""
                }`}
                onClick={() => setActiveResource(resource)}
                aria-controls="unit-1-reader"
                aria-expanded={activeResource?.href === resource.href}
                aria-haspopup="dialog"
                key={resource.label}
              >
                <FileText size={18} aria-hidden="true" />
                <span>
                  <strong>{resource.label}</strong>
                  <small>{resource.detail}</small>
                </span>
                <BookOpen size={15} aria-hidden="true" />
              </button>
            ) : (
              <span
                className="course-resource-item"
                aria-disabled="true"
                key={resource.label}
              >
                <FileText size={18} aria-hidden="true" />
                <span>
                  <strong>{resource.label}</strong>
                  <small>Coming soon</small>
                </span>
              </span>
            ),
          )}
        </div>
      </div>

      {activeResource?.href ? (
        <CoursePdfViewer
          src={sitePublicPath(activeResource.href)}
          title={activeResource.label}
          detail={activeResource.detail}
          onClose={() => setActiveResource(null)}
        />
      ) : null}
    </section>
  );
}

/** The photo inside the turning globe of light, on Home and on the CV page. */
function Portrait({ listens = false }: { listens?: boolean }) {
  // On Home the browser asks for the microphone at once; after a yes the globe moves with the sound in the room.
  useEffect(() => {
    if (!listens) return;
    void startListening();
    return stopListening;
  }, [listens]);
  return (
    <div className="home-portrait" data-portrait="">
      <div className="home-globe">
        <SeaCanvas kind="globe" />
      </div>
      <div className="home-portrait-photo">
        <img
          src={sitePublicPath("/media/profile.png")}
          alt="Dr. Mritunjay Shall Peelam"
          width={240}
          height={240}
        />
      </div>
    </div>
  );
}

function CvPage() {
  const [openedPub, setOpenedPub] = useState<number | null>(null);
  const scholar = useScholar();

  return (
    <section className="page-section cv-page">
      <div className="cv-hero">
        <SeaBanner />
        <Portrait />
        <div>
          <p className="eyebrow">Academic curriculum vitae</p>
          <h1>Dr. Mritunjay Shall Peelam</h1>
          <strong>Assistant Professor (Selection Grade) & Research Faculty, UPES Dehradun</strong>
          <strong className="cv-membership">Senior Member, IEEE</strong>
          <strong className="cv-membership">World Top 1% Scholar, ScholarlyIndex 2026</strong>
          <p>
            Ph.D. researcher working at the intersection of blockchain,
            intelligent transportation, IoT, Edge AI, federated learning, and
            multimodal machine learning.
          </p>
          <div className="cv-actions">
            <a
              className="primary-link"
              href={sitePublicPath("/documents/Dr-Mritunjay-resume.pdf")}
              download="Dr-Mritunjay-Shall-Peelam-Resume.pdf"
            >
              <Download size={17} /> Download PDF
            </a>
            <a
              className="secondary-link"
              href="mailto:mritunjay.peelam@ddn.upes.ac.in"
            >
              <Mail size={17} /> Email
            </a>
          </div>
        </div>
      </div>

      <div className="cv-section">
        <SectionTitle eyebrow="Training">Education</SectionTitle>
        <Timeline items={cvSections.Education} />
      </div>
      <div className="cv-section">
        <SectionTitle eyebrow="Academic journey">Experience</SectionTitle>
        <Timeline items={cvSections.Experience} />
      </div>

      <div className="cv-section">
        <SectionTitle eyebrow="Research identity">Researcher IDs</SectionTitle>
        <ResearcherIds />
      </div>

      <div className="cv-section">
        <SectionTitle count={publications.length} eyebrow="Scholarly output">
          Publications
        </SectionTitle>
        <div className="publication-list">
          {publications.map((publication, index) => (
            <PublicationCard
              compact
              key={publication.title}
              publication={publication}
              index={index}
              open={openedPub === index}
              onToggle={() => setOpenedPub(openedPub === index ? null : index)}
              liveCitation={getCitationCount(publication.title, scholar.papers, publication.citations)}
            />
          ))}
        </div>
      </div>

      <div className="cv-section">
        <SectionTitle eyebrow="Key technical & research systems">
          Research Projects & Systems
        </SectionTitle>
        <div className="detail-grid">
          {[
            [
              "QIoTChain",
              "Quantum IoT-Blockchain fusion framework combining post-quantum cryptographic primitives, lattice-based signatures, and distributed ledgers for Industry 4.0 data protection.",
              "IET Blockchain · 2024",
            ],
            [
              "EVM ITS",
              "Emergency vehicle priority signal preemption and dynamic route optimization using real-time V2X communications and edge computing.",
              "IEEE Transactions on ITS · 2024",
            ],
            [
              "DemocracyGuard",
              "Decentralized electronic voting framework leveraging permissioned blockchain ledgers, zero-knowledge proofs (ZKP), and ring signatures.",
              "Expert Systems · Wiley Top Viewed 2025",
            ],
            [
              "V-Track",
              "Blockchain-enabled IoT system for reliable vehicle location verification, fusing OBD sensors, RSU multi-lateration, and spatial-temporal consensus.",
              "Digital Communications and Networks · 2026",
            ],
            [
              "V2V & V2G Energy Trading",
              "Hyperledger Fabric blockchain & Stackelberg game theoretical model for carbon-intelligent electric vehicle peer-to-peer energy settlements.",
              "IEEE Internet of Things Journal · 2025",
            ],
            [
              "Quantum-Safe Consumer IoT",
              "Explorative deployment of Quantum Key Distribution (QKD) BB84/E91 protocols and quantum digital signatures for resource-constrained smart home nodes.",
              "IEEE Transactions on Consumer Electronics · 2024",
            ],
            [
              "Vehicular Predictive Maintenance",
              "Privacy-preserving Federated Learning (FL) combined with immutable blockchain ledgers for decentralized vehicle component fault diagnosis.",
              "IEEE Transactions on Consumer Electronics · 2024",
            ],
            [
              "FALCON Post-Quantum Signatures",
              "NIST-qualified lattice-based compact signatures for high-speed signature generation and verification in Vehicular Cloud Networks.",
              "Vehicular Communications · 2025",
            ],
          ].map(([title, desc, meta]) => (
            <article key={title}>
              <span>{meta}</span>
              <h3>{title}</h3>
              <p>{desc}</p>
            </article>
          ))}
        </div>
      </div>

      <div className="cv-section">
        <SectionTitle eyebrow="Pedagogy & core instruction">
          Teaching Portfolio
        </SectionTitle>
        <div className="detail-grid">
          {courses.map((course) => (
            <article key={course.title}>
              <span>{course.year}</span>
              <h3>{course.title}</h3>
              <p>{course.description}</p>
            </article>
          ))}
        </div>
      </div>
      <div className="cv-section">
        <SectionTitle eyebrow="Capabilities">Research & Skills</SectionTitle>
        <div className="skill-grid">
          {[
            ["Research", "Blockchain, IoT, Edge AI, Federated Learning"],
            ["Programming", "C, C++, Java, Python, JavaScript, Go, C#"],
            ["Core Subjects", "Data Structures, OS, DBMS, Networks, Algorithms"],
            ["Tools", "LaTeX, Overleaf, Matplotlib, Cryptography, ML"],
          ].map(([title, text]) => (
            <div className="skill-card" key={title}>
              <Code2 size={19} />
              <h3>{title}</h3>
              <p>{text}</p>
            </div>
          ))}
        </div>
      </div>
      <div className="cv-section">
        <SectionTitle eyebrow="Recognition">Selected Awards</SectionTitle>
        <div className="award-grid">
          {[
            "World Top 1% Scholar — ScholarlyIndex 2026 Official Edition",
            "Wiley Top Viewed Article 2025",
            "Outstanding Research Article Award — BITS Pilani",
            "Top 10 Most-Cited Paper — IET Quantum Communication",
            "IETE Academic Top 10",
          ].map((title) => (
            <div className="award-card" key={title}>
              <Award size={20} />
              <strong>{title}</strong>
            </div>
          ))}
        </div>
      </div>
      <div className="cv-section">
        <SectionTitle eyebrow="Continuing education">
          Certificates & FDP
        </SectionTitle>
        <div className="detail-grid">
          {[
            [
              "2026",
              "Advanced Architectures and Real-Time Systems for Intelligent Embedded Applications",
              "E&ICT Academy, IIT Guwahati",
            ],
            [
              "2025",
              "Intelligent Systems and Emerging Technologies in Computing and Electronics",
              "UPES Dehradun with NIT Jamshedpur",
            ],
            ["2022", "Project Management", "E&ICT Academy, IIT Kanpur"],
            [
              "2022",
              "Quantum Computing — Building Concepts Advanced FDP",
              "Amity University Uttar Pradesh",
            ],
            [
              "2020",
              "Quantum Computing",
              "Malaviya National Institute of Technology Jaipur",
            ],
          ].map(([year, title, issuer]) => (
            <article key={title}>
              <span>{year}</span>
              <h3>{title}</h3>
              <p>{issuer}</p>
            </article>
          ))}
        </div>
      </div>
      <div className="cv-section">
        <SectionTitle eyebrow="Academic contribution">
          Professional Service
        </SectionTitle>
        <div className="copy cv-copy-list">
          <p>
            Reviewer for <em>Expert Systems</em>,{" "}
            <em>Intelligent Transportation Systems</em>,{" "}
            <em>Cognitive Computation</em>,{" "}
            <em>Computers and Electrical Engineering</em>, and{" "}
            <em>IET Blockchain</em>.
          </p>
          <p>
            Presented research at international venues including IEEE Global
            Communications Conference (GLOBECOM).
          </p>
          <p>
            Active in academic mentoring, teaching, and interdisciplinary
            research collaborations.
          </p>
        </div>
      </div>
      <div className="cv-section">
        <SectionTitle eyebrow="Communication">Languages</SectionTitle>
        <div className="detail-grid compact-details">
          <article>
            <h3>Hindi</h3>
            <p>Native / Professional proficiency</p>
          </article>
          <article>
            <h3>English</h3>
            <p>Professional proficiency</p>
          </article>
        </div>
      </div>
      <div className="cv-section">
        <SectionTitle eyebrow="Contact record">Personal Details</SectionTitle>
        <div className="profile-details">
          <p>
            <strong>Date of Birth</strong>
            <span>04 April 1992</span>
          </p>
          <p>
            <strong>Gender</strong>
            <span>Male</span>
          </p>
          <p>
            <strong>Marital Status</strong>
            <span>Married</span>
          </p>
          <p>
            <strong>Current Address</strong>
            <span>
              Village and Post Pandari, District Mirzapur, Uttar Pradesh,
              India — 231001
            </span>
          </p>
          <p>
            <strong>Additional Emails</strong>
            <span>
              mritunjay.peelam@pilani.bits-pilani.ac.in ·
              mritunjay.peelam@ddn.upes.ac.in
            </span>
          </p>
        </div>
      </div>
      <div className="cv-section">
        <SectionTitle eyebrow="Academic referees">References</SectionTitle>
        <div className="detail-grid reference-grid">
          {[
            [
              "Prof. Biplab Sikdar",
              "National University of Singapore · bsikdar@nus.edu.sg",
            ],
            [
              "Prof. Mohsen Guizani",
              "MBZUAI · mohsen.guizani@mbzuai.ac.ae",
            ],
            [
              "Prof. G. Sai Sesha Chalapathi",
              "BITS Pilani · gssc@pilani.bits-pilani.ac.in",
            ],
            [
              "Prof. Tejasvi Alladi",
              "BITS Pilani · tejasvi.alladi@pilani.bits-pilani.ac.in",
            ],
            [
              "Prof. Brijesh Kumar Chaurasia",
              "PSIT Kanpur · brijesh.chaurasia@psit.ac.in",
            ],
          ].map(([name, reference]) => (
            <article key={name}>
              <h3>{name}</h3>
              <p>{reference}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

function Timeline({
  items,
}: {
  items: Array<{
    period: string;
    title: string;
    place: string;
    detail: string;
  }>;
}) {
  return (
    <div className="timeline">
      {items.map((item) => (
        <article key={`${item.period}-${item.title}`}>
          <span className="timeline-dot" />
          <time>{item.period}</time>
          <h3>{item.title}</h3>
          <strong>{item.place}</strong>
          <p>{item.detail}</p>
        </article>
      ))}
    </div>
  );
}

function NewsPage() {
  return (
    <section className="page-section">
      <PageIntro
        eyebrow="Milestones"
        title="News"
        description="Academic appointments, recognition, research milestones, and professional development."
      />
      <div className="news-cards">
        {news.map((item, index) => (
          <article key={item.text}>
            <div className="news-icon">
              {index === 0 ? <Award /> : <Sparkles />}
            </div>
            <div>
              <time>{item.date}</time>
              <h2>{item.text}</h2>
              <p>
                A highlight from ongoing academic, research, and professional
                work.
              </p>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

function AwardsPage() {
  const [activeTab, setActiveTab] = useState<"all" | "award" | "fdp" | "honor">("all");

  const achievements = [
    {
      year: "2026",
      category: "honor" as const,
      badge: "Research Ranking",
      icon: Trophy,
      title: "World Top 1% Scholar",
      organization: "ScholarlyIndex, 2026 Official Edition",
      detail:
        "Ranked in the world top 1% in Computer Science and Information Technology. Issued on December 28, 2026.",
      link: { href: TOP_SCHOLAR_VERIFY_URL, label: "Verify this certificate" },
    },
    {
      year: "2026",
      category: "honor" as const,
      badge: "Professional Distinction",
      icon: Award,
      title: "Senior Member, IEEE",
      organization: "Institute of Electrical and Electronics Engineers (IEEE)",
      detail:
        "Elevated to IEEE Senior Member grade in recognition of significant professional experience and contributions to engineering and research.",
    },
    {
      year: "2026",
      category: "award" as const,
      badge: "International Award",
      icon: Trophy,
      title: "Best Researcher Award",
      organization: "International Research Excellence Forum",
      detail:
        "International recognition for research excellence in blockchain, post-quantum security & intelligent transportation systems.",
    },
    {
      year: "2026",
      category: "award" as const,
      badge: "Top Publication Honor",
      icon: Medal,
      title: "Wiley Top Viewed Article 2025",
      organization: "Wiley & Sons Journal Publishing",
      detail:
        "Recognized for DemocracyGuard: Blockchain-based secure voting framework for digital democracy.",
    },
    {
      year: "2026",
      category: "fdp" as const,
      badge: "Faculty Development",
      icon: GraduationCap,
      title: "Advanced Embedded Systems FDP",
      organization: "E&ICT Academy, IIT Guwahati",
      detail:
        "Advanced Architectures and Real-Time Systems for Intelligent Embedded Applications.",
    },
    {
      year: "2025",
      category: "award" as const,
      badge: "Doctoral Award",
      icon: Award,
      title: "Outstanding Research Article Award",
      organization: "BITS Pilani EEE Department",
      detail:
        "BITS Pilani Doctoral Colloquium recognition for work on emergency vehicle management.",
    },
    {
      year: "2025",
      category: "award" as const,
      badge: "Most Cited Honor",
      icon: Sparkles,
      title: "Top 10 Most-Cited Paper Award",
      organization: "IET Quantum Communication",
      detail:
        "Recognition from IET Quantum Communication for Quantum Computing Applications for IoT.",
    },
    {
      year: "2022",
      category: "fdp" as const,
      badge: "Quantum FDP",
      icon: BookOpen,
      title: "Quantum Computing Advanced FDP",
      organization: "Amity University",
      detail: "Faculty development programme on Quantum Computing - Building Concepts Advanced.",
    },
    {
      year: "2022",
      category: "fdp" as const,
      badge: "Management FDP",
      icon: ShieldCheck,
      title: "Project Management FDP",
      organization: "E&ICT Academy, IIT Kanpur",
      detail: "Faculty development programme focused on agile research project execution and management.",
    },
    {
      year: "2020",
      category: "fdp" as const,
      badge: "Professional Program",
      icon: GraduationCap,
      title: "Quantum Computing PDP",
      organization: "MNIT Jaipur",
      detail:
        "Professional development programme at Malaviya National Institute of Technology Jaipur.",
    },
    {
      year: "Honor",
      category: "honor" as const,
      badge: "Academic Honor",
      icon: Trophy,
      title: "Mr. Talented of the Year",
      organization: "Post-Graduate Academic Recognition",
      detail: "Academic & extracurricular excellence recognition during M.Tech post-graduation.",
    },
  ];

  const filtered = activeTab === "all" ? achievements : achievements.filter((a) => a.category === activeTab);

  return (
    <section className="page-section">
      <PageIntro
        eyebrow="Recognition & development"
        title="Awards & FDP"
        description="Research recognition, academic awards, faculty development programmes, and continuing education."
      />
      <div className="filter-strip" style={{ marginBottom: "2rem", display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
        {[
          { key: "all", label: "All Recognitions" },
          { key: "award", label: "Research Awards" },
          { key: "fdp", label: "FDP & Training" },
          { key: "honor", label: "Academic Honors" },
        ].map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key as any)}
            className={`filter-btn ${activeTab === tab.key ? "active" : ""}`}
            style={{
              padding: "0.5rem 1.2rem",
              borderRadius: "9999px",
              fontSize: "0.875rem",
              fontWeight: 500,
              cursor: "pointer",
              transition: "all 0.2s ease",
            }}
          >
            {tab.label}
          </button>
        ))}
      </div>
      <div className="achievement-grid">
        {filtered.map((item) => {
          const IconComp = item.icon;
          return (
            <article key={item.title} className="achievement-card">
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.75rem" }}>
                <span className="year-tag">{item.year}</span>
                <span className="badge-pill" style={{ fontSize: "0.75rem", padding: "0.2rem 0.6rem", borderRadius: "9999px", opacity: 0.85 }}>
                  {item.badge}
                </span>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", marginBottom: "0.5rem" }}>
                <div style={{ padding: "0.5rem", borderRadius: "8px", display: "flex", alignItems: "center", justifyContent: "center" }}>
                  <IconComp size={22} />
                </div>
                <h2 style={{ fontSize: "1.15rem", margin: 0, fontWeight: 600 }}>{item.title}</h2>
              </div>
              <div style={{ fontSize: "0.825rem", fontWeight: 500, opacity: 0.7, marginBottom: "0.5rem" }}>
                {item.organization}
              </div>
              <p style={{ margin: 0, fontSize: "0.9rem", lineHeight: 1.5 }}>{item.detail}</p>
              {"link" in item && item.link && (
                <a className="text-link" href={item.link.href} target="_blank" rel="noreferrer">
                  {item.link.label} <ExternalLink size={13} aria-hidden="true" />
                </a>
              )}
            </article>
          );
        })}
      </div>
    </section>
  );
}

function ProfilesPage() {
  const profiles = [
    {
      name: "Google Scholar",
      note: "Publications, citations, h-index, and research record",
      href: "https://scholar.google.com/citations?user=MdGRPEIAAAAJ",
      icon: SiGooglescholar,
    },
    {
      name: "ORCID",
      note: "Persistent researcher identity · 0000-0002-8022-3815",
      href: "https://orcid.org/0000-0002-8022-3815",
      icon: SiOrcid,
    },
    {
      name: "ScholarlyIndex",
      note: "World ranking, subject areas and research record",
      href: SCHOLARLYINDEX_PROFILE_URL,
      icon: Award,
    },
    {
      name: "LinkedIn",
      note: "Academic experience and professional network",
      href: "https://www.linkedin.com/in/mritunjay-shall-peelam",
      icon: FaLinkedinIn,
    },
    {
      name: "GitHub",
      note: "Code, experiments, teaching resources, and repositories",
      href: "https://github.com/shall786",
      icon: SiGithub,
    },
    {
      name: "YouTube",
      note: "MSP Tutorial lectures and computer science learning",
      href: "https://youtube.com/@msptutorial7884",
      icon: SiYoutube,
    },
  ];
  return (
    <section className="page-section">
      <PageIntro
        eyebrow="Research identity"
        title="Profiles"
        description="Verified academic, professional, and teaching profiles across the web."
      />
      <SectionTitle>Researcher IDs</SectionTitle>
      <ResearcherIds />
      <SectionTitle>Links</SectionTitle>
      <div className="profile-link-grid">
        {profiles.map(({ name, note, href, icon: Icon }) => (
          <a href={href} target="_blank" rel="noreferrer" key={name}>
            <Icon />
            <div>
              <h2>{name}</h2>
              <p>{note}</p>
            </div>
            <ExternalLink size={17} />
          </a>
        ))}
      </div>
    </section>
  );
}

function RepositoriesPage() {
  const repos = [
    {
      title: "Academic Portfolio",
      detail:
        "The independent, theme-free portfolio implementation and content source.",
      tags: ["Next.js", "TypeScript", "CSS"],
    },
    {
      title: "Blockchain Research Experiments",
      detail:
        "Reproducible work around distributed ledgers, IoT, and intelligent transportation systems.",
      tags: ["Blockchain", "IoT", "Research"],
    },
    {
      title: "MSP Tutorial Resources",
      detail:
        "Teaching notes and supporting material for core computer science subjects.",
      tags: ["Education", "Operating Systems", "Software Engineering"],
    },
  ];
  return (
    <section className="page-section">
      <PageIntro
        eyebrow="Open work"
        title="Repositories"
        description="Code, research experiments, and teaching resources maintained across GitHub."
      />
      <div className="repo-grid">
        {repos.map((repo) => (
          <a
            href="https://github.com/shall786"
            target="_blank"
            rel="noreferrer"
            key={repo.title}
          >
            <SiGithub size={23} />
            <h2>{repo.title}</h2>
            <p>{repo.detail}</p>
            <div className="topic-row">
              {repo.tags.map((tag) => (
                <span key={tag}>{tag}</span>
              ))}
            </div>
          </a>
        ))}
      </div>
    </section>
  );
}

function BooksPage() {
  return (
    <section className="page-section">
      <PageIntro
        eyebrow="Reading shelf"
        title="Books"
        description="Selected references supporting teaching, systems research, cryptography, and intelligent computing."
      />
      <div className="books-grid">
        {[
          ["Operating System Concepts", "Silberschatz, Galvin & Gagne"],
          ["Modern Operating Systems", "Andrew S. Tanenbaum"],
          ["Computer Networking: A Top-Down Approach", "Kurose & Ross"],
          ["Introduction to Algorithms", "Cormen, Leiserson, Rivest & Stein"],
          ["Mastering Blockchain", "Imran Bashir"],
          ["Deep Learning", "Goodfellow, Bengio & Courville"],
        ].map(([title, author], index) => (
          <article key={title}>
            <div className={`book-cover cover-${index + 1}`}>
              <BookOpen />
            </div>
            <h2>{title}</h2>
            <p>{author}</p>
          </article>
        ))}
      </div>
    </section>
  );
}

function GamePage() {
  const games = [
    {
      kicker: "Classic Arcade",
      title: "Snake",
      description:
        "Eat food, grow longer, and survive as long as you can without hitting the walls or yourself.",
      overview:
        "Snake is a timeless reflex game: each food pickup grows your body, makes navigation tighter, and turns every move into a strategy decision.",
    },
    {
      kicker: "Royal Board Game",
      title: "Ludo King",
      description:
        "Roll the dice, race four tokens home, capture rivals, and use safe stars to protect your lead.",
      overview:
        "A local 2–4 player match with animated turns, captures, safe squares, home lanes, bonus rolls, and a winner celebration.",
    },
  ];

  return (
    <section className="page-section">
      <PageIntro
        eyebrow="Play"
        title="Game"
        description="A small set of browser games from the original portfolio."
      />
      <div className="game-grid">
        {games.map((game) => (
          <article className="game-card" key={game.title}>
            <p className="eyebrow">{game.kicker}</p>
            <h2>{game.title}</h2>
            <p>{game.description}</p>
            <div className="game-overview">
              <strong>Overview</strong>
              <p>{game.overview}</p>
            </div>
            <span className="primary-link">Play Now</span>
          </article>
        ))}
      </div>
    </section>
  );
}

interface MantraItem {
  id: string;
  deity: string;
  symbol: string;
  title: string;
  sanskrit: string;
  description: string;
  fullVerses: string;
  englishMeaning: string;
}

const dailyMantraList: MantraItem[] = [
  {
    id: "shiva-tandava",
    deity: "Lord Shiva",
    symbol: "ॐ",
    title: "Shiva Tandava Stotram",
    sanskrit: "जटाटवीगलज्जलप्रवाहपावितस्थले गलेऽवलम्ब्य लम्बितां भुजङ्गतुङ्गमालिकाम्। तरत्तुरङ्गमालिकानिनादवद् डमड्डमद् डमड्डमन्निनादवद् डमर्युगं चकार चण्डताण्डवं तनोतु नः शिवः शिवम्॥",
    description: "Powerful Sanskrit verses composed by King Ravana celebrating Lord Shiva's cosmic dance, divine energy, and eternal rhythm.",
    fullVerses: `जटाटवीगलज्जलप्रवाहपावितस्थले
गलेऽवलम्ब्य लम्बितां भुजङ्गतुङ्गमालिकाम् ।
डमड्डमड्डमड्डमन्निनादवड्डमर्वयं
चकार चण्डताण्डवं तनोतु नः शिवः शिवम् ॥१॥

जटाकटाहसम्भ्रमभ्रमन्निलिम्पनिर्झरी-
विलोलवीचिवल्लरीविराजमानमूर्धनि ।
धगद्धगद्धगज्ज्वलल्ललाटपट्टपावके
किशोरचन्द्रशेखरे रतिः प्रतिक्षणं मम ॥२॥

धराधरेन्द्रनन्दिनीविलासबन्धुबन्धुर-
स्फुरद्दिगन्तसन्ततिप्रमोदमानमानसे ।
कृपाकटाक्षधोरणीनिरुद्धदुर्धरापदि
क्वचिद्दिगम्बरे मनो विनोदमेतु वस्तुनि ॥३॥`,
    englishMeaning: "With his neck consecrated by the flow of water that flows from his matted hair, and a garland of high snakes hanging around his neck, Lord Shiva performed his fierce cosmic dance to the sound of damaru.",
  },
  {
    id: "shiv-stotram",
    deity: "Lord Shiva",
    symbol: "ॐ",
    title: "Shiv Stotram (Karpura Gauram)",
    sanskrit: "कर्पूरगौरं करुणावतारं संसारसारम् भुजगेन्द्रहारम्। सदावसन्तं हृदयारविन्दे भवं भवानीसहितं नमामि॥",
    description: "Sacred ancient Sanskrit verse extolling Lord Shiva's compassionate form, pure as camphor, residing in the heart.",
    fullVerses: `कर्पूरगौरं करुणावतारं
संसारसारम् भुजगेन्द्रहारम् ।
सदावसन्तं हृदयारविन्दे
भवं भवानीसहितं नमामि ॥

ध्यायेन्नित्यं महेशं रजतगिरिनिभं चारुचंद्रावतंसं
रत्नाकल्पोज्ज्वलांगं परशुमृगवराभीतिहस्तं प्रसन्नम् ।
पद्मासीनं समन्तात स्तुतममरगणैर्व्याघ्रकृत्तिं वसानं
विश्वाद्यं विश्ववंद्यं निखिलभयहरं पंचवक्त्रं त्रिनेत्रम् ॥`,
    englishMeaning: "I bow to that Lord Shiva together with Goddess Bhavani, who is white as camphor, the incarnation of compassion, the essence of worldly existence, and who resides forever in the lotus heart.",
  },
  {
    id: "shri-hari",
    deity: "Lord Vishnu",
    symbol: "ॐ",
    title: "Shri Hari Stotram",
    sanskrit: "जगज्जालपालं चलत्कण्ठमालं शरद्चन्द्रफालं महादैत्यकालम्। गले मुण्डमालं तनौ रत्नजालं भजे हं भजे हं नृसिंहं विशालम्॥",
    description: "Devotional praise of Lord Vishnu protecting the cosmic order, showering grace, and destroying darkness.",
    fullVerses: `जगज्जालपालं चलत्कण्ठमालं शरद्चन्द्रफालं महादैत्यकालम् ।
गले मुण्डमालं तनौ रत्नजालं भजे हं भजे हं नृसिंहं विशालम् ॥१॥

सुराधीशलीलं जगत्प्राणनीलं घनाकारकालं सुरारिप्रशस्तम् ।
प्रसन्नास्यपद्मं महादैत्यमर्द्यं भजे हं भजे हं मुकुन्दं मुरारिम् ॥२॥

त्रिविक्रमं विशालं महाभैरवाभं महाचक्रधारीं महादिव्यतेजम् ।
सुरेन्द्रैः सुगीतं शरण्यं वरेण्यं भजे हं भजे हं श्रीहरिम् ॥३॥`,
    englishMeaning: "I worship Shri Hari, the protector of the cosmic web, adorned with shimmering garlands, radiant like the autumn moon, and the eternal refuge of all beings.",
  },
  {
    id: "ganapati-stotram",
    deity: "Lord Ganesha",
    symbol: "卐",
    title: "Sankat Vinashan Ganapati Stotram",
    sanskrit: "प्रणम्य शिरसा देवं गौरीपुत्रं विनायकम्। भक्तावासं स्मरेन्नित्यमायुःकामार्थसिद्धये॥ प्रथमं वक्रतुण्डं च एकदन्तं द्वितीयकम्...",
    description: "A sacred prayer to Lord Ganesha for destroying all obstacles, granting intellect, peace, and spiritual fulfillment.",
    fullVerses: `प्रणम्य शिरसा देवं गौरीपुत्रं विनायकम् ।
भक्तावासं स्मरेन्नित्यमायुःकामार्थसिद्धये ॥१॥

प्रथमं वक्रतुण्डं च एकदन्तं द्वितीयकम् ।
तृतीयं कृष्णपिङ्गाक्षं गजवक्त्रं चतुर्थकम् ॥२॥

लम्बोदरं पञ्चमं च षष्ठं विकटमेव च ।
सप्तमं विघ्नराजेन्द्रं धूम्रवर्णं तथाष्टमम् ॥३॥

नवमं भालचन्द्रं च दशमं तु विनायकम् ।
एकादशं गणपतिं द्वादशं तु गजाननम् ॥४॥`,
    englishMeaning: "Bow your head in reverence to Vinayaka, the son of Goddess Gauri. Reciting the twelve names of Ganesha daily removes all obstacles and grants success in every endeavor.",
  },
  {
    id: "hanuman-chalisa",
    deity: "Lord Hanuman",
    symbol: "🚩",
    title: "Hanuman Chalisa",
    sanskrit: "जय हनुमान ज्ञान गुण सागर। जय कपीस तिहुँ लोक उजागर॥ राम दूत अतुलित बल धामा। अंजनि पुत्र पवनसुत नामा॥",
    description: "Forty devotional verses composed by Goswami Tulsidas in praise of Lord Hanuman's strength, wisdom, and devotion.",
    fullVerses: `श्रीगुरु चरन सरोज रज निज मनु मुकुरु सुधारि ।
बरनउँ रघुबर बिमल जसु जो दायकु फल चारि ॥

बुद्धिहीन तनु जानिके सुमिरौं पवन-कुमार ।
बल बुद्धि बिकार ॥

जय हनुमान ज्ञान गुन सागर । जय कपीस तिहुँ लोक उजागर ॥
राम दूत अतुलित बल धामा । अंजनि-पुत्र पवनसुत नामा ॥
महाबीर बिक्रम बजरंगी । कुमति निवार सुमति के संगी ॥
कंचन बरन बिराज सुबेसा । कानन कुंडल कुंचित केसा ॥`,
    englishMeaning: "Victory to Hanuman, ocean of wisdom and virtue! Messenger of Lord Rama, possessor of immeasurable strength, remover of difficulties and bestower of wisdom.",
  },
];

function DailyMantraPage() {
  const [selectedMantra, setSelectedMantra] = useState<MantraItem | null>(null);

  return (
    <section className="page-section">
      <div className="daily-mantra-hero">
        <SeaBanner />
        <p className="daily-mantra-hero-kicker">Sacred Collection</p>
        <h1 className="daily-mantra-hero-title">Daily Mantra</h1>
        <div className="daily-mantra-hero-line">
          <p>
            "Sacred mantra cards with Shiva Tandava Stotram, Sanskrit verses, and Hindi and English meanings."
          </p>
        </div>
        <div className="daily-mantra-hero-rule" />
      </div>

      <div className="daily-mantra-grid">
        {dailyMantraList.map((item) => (
          <div
            key={item.id}
            className="daily-mantra-card"
            onClick={() => setSelectedMantra(item)}
          >
            <div className="daily-mantra-symbol-wrapper">
              <span className="daily-mantra-symbol">{item.symbol}</span>
            </div>
            <span className="daily-mantra-card-deity">{item.deity}</span>
            <h3 className="daily-mantra-card-title">{item.title}</h3>
            <p className="daily-mantra-card-desc">{item.description}</p>
            <div className="daily-mantra-card-sanskrit">{item.sanskrit}</div>
            <div className="daily-mantra-card-footer">
              <span>Read Full Stotram & Meaning</span>
              <ChevronRight size={15} />
            </div>
          </div>
        ))}
      </div>

      {/* Interactive Stotram Reader Modal */}
      {selectedMantra && (
        <div
          className="blog-modal-backdrop"
          onClick={() => setSelectedMantra(null)}
        >
          <div
            className="blog-modal-content"
            onClick={(e) => e.stopPropagation()}
            style={{ maxWidth: "700px" }}
          >
            <button
              className="blog-modal-close"
              onClick={() => setSelectedMantra(null)}
            >
              <X size={18} />
            </button>

            <div style={{ marginBottom: "16px", display: "flex", alignItems: "center", gap: "10px" }}>
              <div className="daily-mantra-symbol-wrapper" style={{ width: "42px", height: "42px", margin: 0 }}>
                <span className="daily-mantra-symbol" style={{ fontSize: "1.3rem" }}>{selectedMantra.symbol}</span>
              </div>
              <div>
                <span className="venue-chip">{selectedMantra.deity}</span>
              </div>
            </div>

            <h2 style={{ fontSize: "1.65rem", marginBottom: "16px", fontWeight: 800 }}>
              {selectedMantra.title}
            </h2>

            <div style={{ marginBottom: "20px" }}>
              <h4 style={{ fontSize: "0.85rem", color: "var(--accent)", textTransform: "uppercase", letterSpacing: "0.1em", marginBottom: "8px", fontWeight: 800 }}>
                Sanskrit Verses (संस्कृत श्लोक)
              </h4>
              <div
                style={{
                  fontSize: "1.05rem",
                  lineHeight: "1.8",
                  fontWeight: 700,
                  whiteSpace: "pre-line",
                  padding: "16px 20px",
                  borderRadius: "16px",
                  background: "color-mix(in srgb, var(--surface) 90%, transparent)",
                  border: "1px solid color-mix(in srgb, var(--accent) 25%, transparent)",
                  color: "var(--text)",
                }}
              >
                {selectedMantra.fullVerses}
              </div>
            </div>

            <div>
              <h4 style={{ fontSize: "0.85rem", color: "var(--accent)", textTransform: "uppercase", letterSpacing: "0.1em", marginBottom: "8px", fontWeight: 800 }}>
                English Meaning & Significance
              </h4>
              <p
                style={{
                  fontSize: "0.92rem",
                  lineHeight: "1.68",
                  color: "var(--muted)",
                  margin: 0,
                }}
              >
                {selectedMantra.englishMeaning}
              </p>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

function ProjectsPage() {
  return (
    <section className="projects-page">
      <PageIntro
        eyebrow="Interactive Work & Systems"
        title="Featured Projects"
        description="Explorations across algorithm design, quantum computing, post-quantum cryptography, and interactive web visualizers."
        count={4}
      />

      <div className="projects-showcase-grid">
<div className="project-feature-card">
          <div>
            <div className="project-badge-tag">
              <Clock3 size={13} /> Windows Desktop Utility
            </div>
            <h3 style={{ fontSize: "1.25rem", fontWeight: 800, marginBottom: "8px" }}>
              Flip Clock for Windows
            </h3>
            <div className="subdomain-badge-banner" style={{ fontSize: "0.78rem", padding: "4px 10px", marginBottom: "12px" }}>
              <span className="subdomain-badge-link">https://dr-mritunjaysp.com/flip-clock</span>
            </div>
            <p style={{ color: "var(--muted)", fontSize: "0.9rem", lineHeight: "1.6", marginBottom: "16px" }}>
              A native Windows screensaver with animated flip cards, flexible time and display settings, and an optional date, name, and hourly quote. Self-contained setup with no extra runtime.
            </p>
            <div className="pub-attributes-row" style={{ marginBottom: "20px" }}>
              <span className="attribute-pill">Windows Screensaver</span>
              <span className="attribute-pill">12/24-hour</span>
              <span className="attribute-pill">Multi-display</span>
              <span className="attribute-pill">Self-contained</span>
            </div>
          </div>
          <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
            <Link className="btn-sort-primary" href="/flip-clock" style={{ flex: "1", textDecoration: "none", textAlign: "center", justifyContent: "center" }}>
              Explore Flip Clock <ChevronRight size={16} />
            </Link>
          </div>
        </div>

        <div className="project-feature-card">
          <div>
            <div className="project-badge-tag">
              <Sparkles size={13} /> Interactive Workbench
            </div>
            <h3 style={{ fontSize: "1.25rem", fontWeight: 800, marginBottom: "8px" }}>
              Sorting Visualizer System
            </h3>
            <div className="subdomain-badge-banner" style={{ fontSize: "0.78rem", padding: "4px 10px", marginBottom: "12px" }}>
              <span className="subdomain-badge-link">https://dr-mritunjaysp.com/sorting-visualizer</span>
            </div>
            <p style={{ color: "var(--muted)", fontSize: "0.9rem", lineHeight: "1.6", marginBottom: "16px" }}>
              Interactive algorithm animation suite built with step-by-step playback controls, real-time comparisons & swaps telemetry, and Web Audio API tone feedback.
            </p>
            <div className="pub-attributes-row" style={{ marginBottom: "20px" }}>
              <span className="attribute-pill">Algorithms</span>
              <span className="attribute-pill">Interactive Visualizer</span>
              <span className="attribute-pill">React 19</span>
              <span className="attribute-pill">Web Audio API</span>
            </div>
          </div>
          <Link className="btn-sort-primary" href="/sorting-visualizer" style={{ textDecoration: "none", textAlign: "center", justifyContent: "center" }}>
            Launch Visualizer <ChevronRight size={16} />
          </Link>
        </div>

        <div className="project-feature-card">
          <div>
            <div className="project-badge-tag">
              <Sparkles size={13} strokeWidth={2.5} color="#10b981" /> Multi-Monitor Pen System
            </div>
            <h3 style={{ fontSize: "1.25rem", fontWeight: 800, marginBottom: "8px" }}>
              Inkora PenApp Ink Studio
            </h3>
            <div className="subdomain-badge-banner" style={{ fontSize: "0.78rem", padding: "4px 10px", marginBottom: "12px" }}>
              <span className="subdomain-badge-link">https://dr-mritunjaysp.com/inkora</span>
            </div>
            <p style={{ color: "var(--muted)", fontSize: "0.9rem", lineHeight: "1.6", marginBottom: "16px" }}>
              Windows 10/11 multi-monitor transparent glass overlay annotation app featuring Catmull-Rom smooth splines, laser pointers, shape tools, highlighters, and offline installer.
            </p>
            <div className="pub-attributes-row" style={{ marginBottom: "20px" }}>
              <span className="attribute-pill">C# WPF & Web Canvas</span>
              <span className="attribute-pill">Multi-Monitor Glass Overlay</span>
              <span className="attribute-pill">Catmull-Rom Spline</span>
              <span className="attribute-pill">Subdomain App</span>
            </div>
          </div>
          <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
            <Link className="btn-sort-primary" href="/inkora" style={{ flex: "1", textDecoration: "none", textAlign: "center", justifyContent: "center" }}>
              Open Inkora PenApp <ChevronRight size={16} />
            </Link>
            <a
              className="btn-sort-secondary"
              href={sitePublicPath(INKORA_INSTALLER_URL)}
              download="Inkora-Setup-1.0.0-x64.exe"
              style={{ textDecoration: "none", display: "inline-flex", alignItems: "center", gap: "6px", fontSize: "0.86rem", padding: "8px 14px" }}
            >
              <Download size={15} /> Download .exe Setup
            </a>
          </div>
        </div>

        <div className="project-feature-card">
          <div>
            <div className="project-badge-tag">
              <Sparkles size={13} strokeWidth={2.5} color="#10b981" /> Hand Gesture AI Vision Studio
            </div>
            <h3 style={{ fontSize: "1.25rem", fontWeight: 800, marginBottom: "8px" }}>
              MSP Live Frame AI Studio
            </h3>
            <div className="subdomain-badge-banner" style={{ fontSize: "0.78rem", padding: "4px 10px", marginBottom: "12px" }}>
              <span className="subdomain-badge-link">https://dr-mritunjaysp.com/msp-live-frame</span>
            </div>
            <p style={{ color: "var(--muted)", fontSize: "0.9rem", lineHeight: "1.6", marginBottom: "16px" }}>
              Real-time AI video-to-video hand-gesture framing system powered by MediaPipe Hand Landmarker, Decart Lucy 2.5 WebRTC, and zero-latency GPU canvas artistic filters. Created by Dr. Mritunjay Shall Peelam.
            </p>
            <div className="pub-attributes-row" style={{ marginBottom: "20px" }}>
              <span className="attribute-pill">MediaPipe Vision</span>
              <span className="attribute-pill">Decart Lucy 2.5 WebRTC</span>
              <span className="attribute-pill">Hand Box Hysteresis</span>
              <span className="attribute-pill">Subdomain App</span>
            </div>
          </div>
          <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
            <Link className="btn-sort-primary" href="/msp-live-frame" style={{ flex: "1", textDecoration: "none", textAlign: "center", justifyContent: "center", background: "linear-gradient(135deg, #10b981, #059669)" }}>
              Launch MSP Live Frame <ChevronRight size={16} />
            </Link>
          </div>
        </div>

        <div className="project-feature-card">
          <div>
            <div className="project-badge-tag">
              <Code2 size={13} /> Research System
            </div>
            <h3 style={{ fontSize: "1.25rem", fontWeight: 800, marginBottom: "8px" }}>
              QIoTChain: Quantum IoT Blockchain
            </h3>
            <p style={{ color: "var(--muted)", fontSize: "0.9rem", lineHeight: "1.6", marginBottom: "16px" }}>
              Quantum-resilient blockchain architecture for Industry 4.0 IoT edge devices incorporating post-quantum cryptographic primitives (QKD & QRNG).
            </p>
            <div className="pub-attributes-row" style={{ marginBottom: "20px" }}>
              <span className="attribute-pill">Quantum Computing</span>
              <span className="attribute-pill">Blockchain</span>
              <span className="attribute-pill">Post-Quantum Crypto</span>
            </div>
          </div>
          <Link className="btn-sort-secondary" href="/publications" style={{ textDecoration: "none", textAlign: "center", justifyContent: "center" }}>
            View Publication <ExternalLink size={14} />
          </Link>
        </div>

        <div className="project-feature-card">
          <div>
            <div className="project-badge-tag">
              <BarChart3 size={13} /> Simulation Engine
            </div>
            <h3 style={{ fontSize: "1.25rem", fontWeight: 800, marginBottom: "8px" }}>
              Quantum Edge UAV Fleet Router
            </h3>
            <p style={{ color: "var(--muted)", fontSize: "0.9rem", lineHeight: "1.6", marginBottom: "16px" }}>
              Quantum approximate optimization algorithm (QAOA) based route planner for autonomous UAV swarms operating under dynamic network constraints.
            </p>
            <div className="pub-attributes-row" style={{ marginBottom: "20px" }}>
              <span className="attribute-pill">QAOA</span>
              <span className="attribute-pill">UAV Swarms</span>
              <span className="attribute-pill">Optimization</span>
            </div>
          </div>
          <Link className="btn-sort-secondary" href="/publications" style={{ textDecoration: "none", textAlign: "center", justifyContent: "center" }}>
            Explore Research <ExternalLink size={14} />
          </Link>
        </div>

        <div className="project-feature-card">
          <div>
            <div className="project-badge-tag">
              <Layers size={13} /> Analytics Platform
            </div>
            <h3 style={{ fontSize: "1.25rem", fontWeight: 800, marginBottom: "8px" }}>
              Real-time Scholar & Visitor Hub
            </h3>
            <p style={{ color: "var(--muted)", fontSize: "0.9rem", lineHeight: "1.6", marginBottom: "16px" }}>
              Distributed real-time pub-sub sync engine powered by Firebase RTDB & REST fallbacks tracking global academic metrics and page engagement.
            </p>
            <div className="pub-attributes-row" style={{ marginBottom: "20px" }}>
              <span className="attribute-pill">Firebase RTDB</span>
              <span className="attribute-pill">Pub-Sub</span>
              <span className="attribute-pill">REST Analytics</span>
            </div>
          </div>
          <Link className="btn-sort-secondary" href="/" style={{ textDecoration: "none", textAlign: "center", justifyContent: "center" }}>
            View Live Dashboard <ExternalLink size={14} />
          </Link>
        </div>
      </div>
      <SeaPhotoCredits />
    </section>
  );
}

type AlgorithmType =
  | "bubble"
  | "selection"
  | "insertion"
  | "merge"
  | "quick"
  | "heap";

interface AlgorithmInfo {
  name: string;
  bestTime: string;
  avgTime: string;
  worstTime: string;
  space: string;
  stable: string;
  description: string;
  details: string;
}

const ALGORITHMS_INFO: Record<AlgorithmType, AlgorithmInfo> = {
  bubble: {
    name: "Bubble Sort",
    bestTime: "O(n)",
    avgTime: "O(n²)",
    worstTime: "O(n²)",
    space: "O(1)",
    stable: "Yes",
    description:
      "Repeatedly steps through the array, compares adjacent elements and swaps them if out of order.",
    details:
      "Simple comparison-based algorithm suitable for teaching basic sorting mechanics. Efficient primarily for small or nearly sorted datasets.",
  },
  selection: {
    name: "Selection Sort",
    bestTime: "O(n²)",
    avgTime: "O(n²)",
    worstTime: "O(n²)",
    space: "O(1)",
    stable: "No",
    description:
      "Divides input into sorted and unsorted regions, repeatedly selecting the minimum element from the unsorted region.",
    details:
      "Performs O(n²) comparisons but minimizes total memory write operations (at most n swaps), making it efficient when memory writes are expensive.",
  },
  insertion: {
    name: "Insertion Sort",
    bestTime: "O(n)",
    avgTime: "O(n²)",
    worstTime: "O(n²)",
    space: "O(1)",
    stable: "Yes",
    description:
      "Builds the sorted array one item at a time by inserting elements into their correct location relative to sorted items.",
    details:
      "Highly adaptive algorithm that excels on small datasets (n <= 15) and online streaming data arriving sequentially.",
  },
  merge: {
    name: "Merge Sort",
    bestTime: "O(n log n)",
    avgTime: "O(n log n)",
    worstTime: "O(n log n)",
    space: "O(n)",
    stable: "Yes",
    description:
      "Divide-and-conquer algorithm that recursively splits the array into halves, sorts them, and merges them together.",
    details:
      "Provides guaranteed O(n log n) performance regardless of initial array ordering, ideal for external sorting and linked lists.",
  },
  quick: {
    name: "Quick Sort",
    bestTime: "O(n log n)",
    avgTime: "O(n log n)",
    worstTime: "O(n²)",
    space: "O(log n)",
    stable: "No",
    description:
      "Selects a 'pivot' element and partitions the array such that elements smaller than pivot go left and larger go right.",
    details:
      "Widely used in production standard libraries due to superior cache locality and minimal auxiliary space consumption.",
  },
  heap: {
    name: "Heap Sort",
    bestTime: "O(n log n)",
    avgTime: "O(n log n)",
    worstTime: "O(n log n)",
    space: "O(1)",
    stable: "No",
    description:
      "Converts the array into a Binary Max-Heap, then repeatedly extracts the maximum element and restores heap property.",
    details:
      "Combines the in-place storage efficiency of selection sort with the guaranteed O(n log n) time complexity of merge sort.",
  },
};

function playTone(val: number, maxVal: number, audioEnabled: boolean) {
  if (!audioEnabled || typeof window === "undefined") return;
  try {
    const AudioContextClass =
      window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioContextClass) return;
    const ctx = new AudioContextClass();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const freq = 140 + (val / maxVal) * 550;
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    osc.type = "sine";
    gain.gain.setValueAtTime(0.03, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.07);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.07);
  } catch {
    // Ignore audio context autoplay restrictions
  }
}

function SortingVisualizerPage() {
  const [algorithm, setAlgorithm] = useState<AlgorithmType>("quick");
  const [arraySize, setArraySize] = useState<number>(30);
  const [speed, setSpeed] = useState<number>(40);
  const [audioEnabled, setAudioEnabled] = useState<boolean>(true);
  const [copied, setCopied] = useState<boolean>(false);

  const [array, setArray] = useState<number[]>([]);
  const [comparedIndices, setComparedIndices] = useState<number[]>([]);
  const [swappedIndices, setSwappedIndices] = useState<number[]>([]);
  const [sortedIndices, setSortedIndices] = useState<number[]>([]);
  const [pivotIndex, setPivotIndex] = useState<number | null>(null);

  const [isSorting, setIsSorting] = useState<boolean>(false);
  const [isPaused, setIsPaused] = useState<boolean>(false);

  const [comparisons, setComparisons] = useState<number>(0);
  const [swaps, setSwaps] = useState<number>(0);
  const [startTime, setStartTime] = useState<number | null>(null);
  const [elapsedTime, setElapsedTime] = useState<number>(0);

  const stepsRef = useRef<any[]>([]);
  const stepIdxRef = useRef<number>(0);
  const isSortingRef = useRef<boolean>(false);
  const isPausedRef = useRef<boolean>(false);
  const timerRef = useRef<any>(null);

  const generateRandomArray = (size: number) => {
    const newArr: number[] = [];
    for (let i = 0; i < size; i++) {
      newArr.push(Math.floor(Math.random() * 260) + 20);
    }
    setArray(newArr);
    setComparedIndices([]);
    setSwappedIndices([]);
    setSortedIndices([]);
    setPivotIndex(null);
    setComparisons(0);
    setSwaps(0);
    setElapsedTime(0);
    setStartTime(null);
    setIsSorting(false);
    setIsPaused(false);
    isSortingRef.current = false;
    isPausedRef.current = false;
    if (timerRef.current) clearTimeout(timerRef.current);
  };

  useEffect(() => {
    generateRandomArray(arraySize);
  }, [arraySize]);

  const handleCopySubdomain = () => {
    if (typeof window !== "undefined") {
      navigator.clipboard.writeText("https://dr-mritunjaysp.com/sorting-visualizer");
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const generateAllSteps = (alg: AlgorithmType, initialArray: number[]) => {
    const steps: any[] = [];
    const a = [...initialArray];
    const n = a.length;

    if (alg === "bubble") {
      for (let i = 0; i < n - 1; i++) {
        for (let j = 0; j < n - i - 1; j++) {
          steps.push({ type: "compare", indices: [j, j + 1] });
          if (a[j] > a[j + 1]) {
            [a[j], a[j + 1]] = [a[j + 1], a[j]];
            steps.push({ type: "swap", indices: [j, j + 1], array: [...a] });
          }
        }
        steps.push({ type: "sorted", index: n - 1 - i });
      }
      steps.push({ type: "sorted", index: 0 });
    } else if (alg === "selection") {
      for (let i = 0; i < n - 1; i++) {
        let minIdx = i;
        for (let j = i + 1; j < n; j++) {
          steps.push({ type: "compare", indices: [minIdx, j] });
          if (a[j] < a[minIdx]) {
            minIdx = j;
          }
        }
        if (minIdx !== i) {
          [a[i], a[minIdx]] = [a[minIdx], a[i]];
          steps.push({ type: "swap", indices: [i, minIdx], array: [...a] });
        }
        steps.push({ type: "sorted", index: i });
      }
      steps.push({ type: "sorted", index: n - 1 });
    } else if (alg === "insertion") {
      steps.push({ type: "sorted", index: 0 });
      for (let i = 1; i < n; i++) {
        let j = i;
        while (j > 0) {
          steps.push({ type: "compare", indices: [j - 1, j] });
          if (a[j] < a[j - 1]) {
            [a[j], a[j - 1]] = [a[j - 1], a[j]];
            steps.push({ type: "swap", indices: [j - 1, j], array: [...a] });
            j--;
          } else {
            break;
          }
        }
      }
      for (let i = 0; i < n; i++) {
        steps.push({ type: "sorted", index: i });
      }
    } else if (alg === "merge") {
      const helper = (start: number, end: number) => {
        if (start >= end) return;
        const mid = Math.floor((start + end) / 2);
        helper(start, mid);
        helper(mid + 1, end);

        let left = start;
        let right = mid + 1;
        const temp: number[] = [];

        while (left <= mid && right <= end) {
          steps.push({ type: "compare", indices: [left, right] });
          if (a[left] <= a[right]) {
            temp.push(a[left++]);
          } else {
            temp.push(a[right++]);
          }
        }
        while (left <= mid) temp.push(a[left++]);
        while (right <= end) temp.push(a[right++]);

        for (let i = 0; i < temp.length; i++) {
          a[start + i] = temp[i];
          steps.push({ type: "overwrite", index: start + i, value: temp[i], array: [...a] });
        }
      };
      helper(0, n - 1);
      for (let i = 0; i < n; i++) {
        steps.push({ type: "sorted", index: i });
      }
    } else if (alg === "quick") {
      const partition = (low: number, high: number): number => {
        const pivot = a[high];
        steps.push({ type: "pivot", index: high });
        let i = low - 1;
        for (let j = low; j < high; j++) {
          steps.push({ type: "compare", indices: [j, high] });
          if (a[j] < pivot) {
            i++;
            [a[i], a[j]] = [a[j], a[i]];
            steps.push({ type: "swap", indices: [i, j], array: [...a] });
          }
        }
        [a[i + 1], a[high]] = [a[high], a[i + 1]];
        steps.push({ type: "swap", indices: [i + 1, high], array: [...a] });
        return i + 1;
      };

      const quickSortHelper = (low: number, high: number) => {
        if (low < high) {
          const pi = partition(low, high);
          steps.push({ type: "sorted", index: pi });
          quickSortHelper(low, pi - 1);
          quickSortHelper(pi + 1, high);
        } else if (low === high) {
          steps.push({ type: "sorted", index: low });
        }
      };

      quickSortHelper(0, n - 1);
      for (let i = 0; i < n; i++) {
        steps.push({ type: "sorted", index: i });
      }
    } else if (alg === "heap") {
      const heapify = (size: number, i: number) => {
        let largest = i;
        const left = 2 * i + 1;
        const right = 2 * i + 2;

        if (left < size) {
          steps.push({ type: "compare", indices: [left, largest] });
          if (a[left] > a[largest]) largest = left;
        }
        if (right < size) {
          steps.push({ type: "compare", indices: [right, largest] });
          if (a[right] > a[largest]) largest = right;
        }

        if (largest !== i) {
          [a[i], a[largest]] = [a[largest], a[i]];
          steps.push({ type: "swap", indices: [i, largest], array: [...a] });
          heapify(size, largest);
        }
      };

      for (let i = Math.floor(n / 2) - 1; i >= 0; i--) {
        heapify(n, i);
      }

      for (let i = n - 1; i > 0; i--) {
        [a[0], a[i]] = [a[i], a[0]];
        steps.push({ type: "swap", indices: [0, i], array: [...a] });
        steps.push({ type: "sorted", index: i });
        heapify(i, 0);
      }
      steps.push({ type: "sorted", index: 0 });
    }

    return steps;
  };

  const runVisualization = () => {
    if (isSortingRef.current) return;
    const steps = generateAllSteps(algorithm, array);
    stepsRef.current = steps;
    stepIdxRef.current = 0;
    setIsSorting(true);
    setIsPaused(false);
    isSortingRef.current = true;
    isPausedRef.current = false;
    const st = Date.now();
    setStartTime(st);

    let compCount = 0;
    let swapCount = 0;

    const executeNextStep = () => {
      if (!isSortingRef.current || isPausedRef.current) return;

      if (stepIdxRef.current >= stepsRef.current.length) {
        setIsSorting(false);
        isSortingRef.current = false;
        setComparedIndices([]);
        setSwappedIndices([]);
        setPivotIndex(null);
        setSortedIndices(Array.from({ length: arraySize }, (_, idx) => idx));
        setElapsedTime(Date.now() - st);
        return;
      }

      const step = stepsRef.current[stepIdxRef.current];
      stepIdxRef.current++;

      if (step.type === "compare") {
        compCount++;
        setComparisons(compCount);
        setComparedIndices(step.indices);
        setSwappedIndices([]);
        playTone(array[step.indices[0]] || 100, 280, audioEnabled);
      } else if (step.type === "swap") {
        swapCount++;
        setSwaps(swapCount);
        setArray(step.array);
        setSwappedIndices(step.indices);
        setComparedIndices([]);
        playTone(step.array[step.indices[0]] || 100, 280, audioEnabled);
      } else if (step.type === "overwrite") {
        swapCount++;
        setSwaps(swapCount);
        setArray(step.array);
        setSwappedIndices([step.index]);
        setComparedIndices([]);
        playTone(step.value, 280, audioEnabled);
      } else if (step.type === "pivot") {
        setPivotIndex(step.index);
      } else if (step.type === "sorted") {
        setSortedIndices((prev) => [...prev, step.index]);
      }

      setElapsedTime(Date.now() - st);
      const delay = Math.max(2, 200 - speed * 3.8);
      timerRef.current = setTimeout(executeNextStep, delay);
    };

    executeNextStep();
  };

  const handlePauseResume = () => {
    if (!isSorting) return;
    const nextPaused = !isPaused;
    setIsPaused(nextPaused);
    isPausedRef.current = nextPaused;
  };

  const currentInfo = ALGORITHMS_INFO[algorithm];
  const maxVal = Math.max(...array, 280);

  return (
    <section className="sorting-page">
      <PageIntro
        eyebrow="Interactive Algorithm Workbench"
        title="Sorting Visualizer"
        description="Step-by-step interactive sorting visualizer with real-time comparison tracking, execution telemetry, and audio feedback synthesizer."
      />

      <div className="subdomain-badge-banner">
        <span>Sub-domain link:</span>
        <a
          href="https://dr-mritunjaysp.com/sorting-visualizer"
          className="subdomain-badge-link"
          target="_blank"
          rel="noopener noreferrer"
        >
          https://dr-mritunjaysp.com/sorting-visualizer
        </a>
        <button
          className="subdomain-copy-btn"
          onClick={handleCopySubdomain}
          title="Copy URL"
        >
          {copied ? <Check size={13} color="#10b981" /> : <Copy size={13} />}
          <span style={{ marginLeft: "4px" }}>{copied ? "Copied!" : "Copy"}</span>
        </button>
      </div>

      <div className="sorting-workbench">
        <div className="sorting-control-panel">
          <div className="sorting-controls-grid">
            <div className="sorting-select-group">
              <label>Select Algorithm</label>
              <select
                className="sorting-select"
                value={algorithm}
                onChange={(e) => {
                  setAlgorithm(e.target.value as AlgorithmType);
                  generateRandomArray(arraySize);
                }}
                disabled={isSorting}
              >
                <option value="quick">Quick Sort (Average O(n log n))</option>
                <option value="merge">Merge Sort (Guaranteed O(n log n))</option>
                <option value="heap">Heap Sort (In-place O(n log n))</option>
                <option value="insertion">Insertion Sort (O(n²))</option>
                <option value="selection">Selection Sort (O(n²))</option>
                <option value="bubble">Bubble Sort (O(n²))</option>
              </select>
            </div>

            <div className="sorting-slider-group">
              <label>Array Size: {arraySize} Bars</label>
              <input
                type="range"
                className="sorting-slider"
                min={10}
                max={70}
                value={arraySize}
                onChange={(e) => setArraySize(Number(e.target.value))}
                disabled={isSorting}
              />
            </div>

            <div className="sorting-slider-group">
              <label>Animation Speed: {speed}%</label>
              <input
                type="range"
                className="sorting-slider"
                min={1}
                max={50}
                value={speed}
                onChange={(e) => setSpeed(Number(e.target.value))}
              />
            </div>
          </div>

          <div className="sorting-actions-row">
            <button
              className="btn-sort-primary"
              onClick={runVisualization}
              disabled={isSorting && !isPaused}
            >
              <Play size={16} /> {isSorting ? "Sorting..." : "Start Sorting"}
            </button>

            {isSorting && (
              <button
                className="btn-sort-secondary"
                onClick={handlePauseResume}
              >
                {isPaused ? <Play size={15} /> : <Pause size={15} />}
                {isPaused ? "Resume" : "Pause"}
              </button>
            )}

            <button
              className="btn-sort-secondary"
              onClick={() => generateRandomArray(arraySize)}
            >
              <RotateCcw size={15} /> Reset Array
            </button>

            <button
              className="btn-sort-secondary"
              onClick={() => setAudioEnabled(!audioEnabled)}
              title="Toggle Audio Feedback"
            >
              {audioEnabled ? <Volume2 size={15} color="#10b981" /> : <VolumeX size={15} />}
              {audioEnabled ? "Sound ON" : "Muted"}
            </button>
          </div>
        </div>

        <div className="sorting-canvas-container">
          <div className="sorting-status-bar">
            <div className="sorting-telemetry">
              <span>
                Comparisons: <strong>{comparisons}</strong>
              </span>
              <span>
                Swaps / Writes: <strong>{swaps}</strong>
              </span>
              <span>
                Time: <strong>{(elapsedTime / 1000).toFixed(2)}s</strong>
              </span>
            </div>
            <div
              style={{
                fontSize: "0.82rem",
                fontWeight: 750,
                color: isSorting
                  ? isPaused
                    ? "#f59e0b"
                    : "#3b82f6"
                  : sortedIndices.length === arraySize
                  ? "#10b981"
                  : "var(--muted)",
              }}
            >
              Status:{" "}
              {isSorting
                ? isPaused
                  ? "Paused"
                  : "Sorting..."
                : sortedIndices.length === arraySize
                ? "Sorted!"
                : "Idle"}
            </div>
          </div>

          <div className="sorting-bars-frame">
            {array.map((val, idx) => {
              const isComp = comparedIndices.includes(idx);
              const isSwap = swappedIndices.includes(idx);
              const isSorted = sortedIndices.includes(idx);
              const isPivot = pivotIndex === idx;

              let barClass = "default";
              if (isSorted) barClass = "sorted";
              else if (isSwap) barClass = "swap";
              else if (isComp) barClass = "compare";
              else if (isPivot) barClass = "pivot";

              const heightPercent = Math.max(8, Math.round((val / maxVal) * 100));

              return (
                <div
                  key={idx}
                  className={`sorting-bar ${barClass}`}
                  style={{ height: `${heightPercent}%` }}
                >
                  {arraySize <= 35 && val}
                </div>
              );
            })}
          </div>
        </div>

        <div className="algo-info-card">
          <h3 style={{ fontSize: "1.2rem", fontWeight: 800, marginBottom: "6px" }}>
            {currentInfo.name} Algorithm Breakdown
          </h3>
          <p style={{ color: "var(--muted)", fontSize: "0.92rem", lineHeight: "1.6" }}>
            {currentInfo.description}
          </p>

          <div className="algo-info-grid">
            <div className="algo-stat-box">
              <div className="algo-stat-label">Best Case</div>
              <div className="algo-stat-val">{currentInfo.bestTime}</div>
            </div>
            <div className="algo-stat-box">
              <div className="algo-stat-label">Average Case</div>
              <div className="algo-stat-val">{currentInfo.avgTime}</div>
            </div>
            <div className="algo-stat-box">
              <div className="algo-stat-label">Worst Case</div>
              <div className="algo-stat-val">{currentInfo.worstTime}</div>
            </div>
            <div className="algo-stat-box">
              <div className="algo-stat-label">Space Complexity</div>
              <div className="algo-stat-val">{currentInfo.space}</div>
            </div>
            <div className="algo-stat-box">
              <div className="algo-stat-label">Stable Sort</div>
              <div className="algo-stat-val">{currentInfo.stable}</div>
            </div>
          </div>

          <p style={{ color: "var(--muted)", fontSize: "0.88rem", lineHeight: "1.65", margin: 0 }}>
            {currentInfo.details}
          </p>
        </div>
      </div>
    </section>
  );
}

type Person = {
  name: string;
  role: string;
  place: string;
  scholar: string;
  photo?: string;
  /** Papers whose author line on this site shortens the list, by DOI. */
  also?: string[];
};

const METAVERSE_DOI = "https://doi.org/10.1002/cae.70018";

/** The co-author list of the Google Scholar profile, read on 29 Dec 2026. */
const people: Person[] = [
  { name: "Vinay Chamola", role: "Associate Professor", place: "BITS Pilani, India", scholar: "pL5TogoAAAAJ", photo: "vinay-chamola" },
  { name: "Brijesh Kumar Chaurasia", role: "", place: "Bundelkhand University, Jhansi, India", scholar: "6_mlT18AAAAJ", photo: "brijesh-kumar-chaurasia" },
  { name: "Biplab Sikdar", role: "Provost's Chair Professor", place: "National University of Singapore", scholar: "UR6fy_AAAAAJ", photo: "biplab-sikdar" },
  { name: "Siva Sai", role: "Research Fellow", place: "National University of Singapore", scholar: "et-EvAcAAAAJ", photo: "siva-sai" },
  { name: "Victor Hugo C. de Albuquerque", role: "Lead, Biomedical Data Analytics Research Group", place: "Federal University of Ceará, Brazil", scholar: "meI2k88AAAAJ", photo: "victor-hugo-albuquerque", also: [METAVERSE_DOI] },
  { name: "Mufti Mahmud", role: "Distinguished Professor", place: "King Fahd University of Petroleum and Minerals, Saudi Arabia", scholar: "L8em2YoAAAAJ", photo: "mufti-mahmud", also: [METAVERSE_DOI] },
  { name: "David Joseph Brown", role: "Professor in Interactive Systems for Social Inclusion", place: "Nottingham Trent University, United Kingdom", scholar: "4fiZo_IAAAAJ", photo: "david-brown", also: [METAVERSE_DOI] },
  { name: "Ritawari Pareek", role: "Department of Computer Science and Engineering", place: "Jaypee Institute of Information Technology, India", scholar: "CORlXr4AAAAJ", also: [METAVERSE_DOI] },
  { name: "Mohsen Guizani", role: "Fellow, IEEE", place: "Mohamed bin Zayed University of Artificial Intelligence, UAE", scholar: "RigrYkcAAAAJ", photo: "mohsen-guizani" },
  { name: "Dusit Niyato", role: "Professor", place: "Nanyang Technological University, Singapore", scholar: "T8sVhLMAAAAJ", photo: "dusit-niyato" },
  { name: "Vikas Hassija", role: "Associate Professor", place: "Kalinga Institute of Industrial Technology, India", scholar: "X45MXxsAAAAJ", photo: "vikas-hassija", also: [METAVERSE_DOI] },
  { name: "Uday Mittal", role: "Doctoral student", place: "BITS Pilani, India", scholar: "N8CbNzEAAAAJ", photo: "uday-mittal" },
  { name: "Anushka Singh", role: "", place: "Kalinga Institute of Industrial Technology, India", scholar: "6iomhIcAAAAJ", also: [METAVERSE_DOI] },
  { name: "Sherali Zeadally", role: "University Research Professor", place: "University of Kentucky, USA", scholar: "ObOXNU4AAAAJ", photo: "sherali-zeadally" },
  { name: "Gaurav Kumar", role: "Graduate student in Computer Science", place: "New York University, USA", scholar: "nZsmobYAAAAJ", photo: "gaurav-kumar" },
  { name: "Buddhi Prakash Sharma", role: "Ph.D.", place: "BITS Pilani, India", scholar: "JrBxjKwAAAAJ", photo: "buddhi-prakash-sharma" },
  { name: "Anu Gupta", role: "", place: "BITS Pilani, India", scholar: "P45qrY8AAAAJ", photo: "anu-gupta" },
  { name: "Rahul Johari", role: "SWINGER research group", place: "GGSIP University, Delhi, India", scholar: "A4eUrCUAAAAJ", photo: "rahul-johari" },
  { name: "Man Mohan Shukla", role: "Group Director", place: "Pranveer Singh Institute of Technology, Kanpur, India", scholar: "973KbrsAAAAJ", photo: "man-mohan-shukla" },
  { name: "Devika Sangwan", role: "Professor, Humanities and Social Sciences", place: "BITS Pilani, India", scholar: "o6EhYcoAAAAJ", photo: "devika-sangwan", also: [METAVERSE_DOI] },
  { name: "Naren", role: "PhD student", place: "National University of Singapore", scholar: "rErDz2UAAAAJ", photo: "naren", also: ["https://doi.org/10.1109/TITS.2024.3440474"] },
  { name: "Kunjan Shah", role: "PhD", place: "BITS Pilani, India", scholar: "5miEofsAAAAJ", photo: "kunjan-shah" },
  { name: "Aditya Kumar Sharma", role: "Ph.D. candidate", place: "National Tsing Hua University, Taiwan", scholar: "ieuXw3YAAAAJ", photo: "aditya-kumar-sharma" },
];

const sharedPapers = (person: Person) =>
  publications.filter(
    (publication) =>
      publication.authors.split(/,\s*and\s+|,\s*|\s+and\s+/).includes(person.name) ||
      person.also?.some((doi) => doi.toLowerCase() === publication.doi?.toLowerCase()),
  );

const initialsOf = (name: string) => {
  const words = name.split(" ").filter((word) => /^[A-Z]/.test(word));
  return words.length > 1 ? words[0][0] + words[words.length - 1][0] : words[0][0];
};

function PeoplePage() {
  const cards = people
    .map((person) => ({ ...person, papers: sharedPapers(person) }))
    .sort((a, b) => b.papers.length - a.papers.length);

  return (
    <section className="page-section">
      <PageIntro
        eyebrow="Co-authors"
        title="People"
        description={`The ${people.length} co-authors on my Google Scholar profile, and the papers we wrote together.`}
      />
      <ul className="people-grid">
        {cards.map((person) => (
          <li className="person-card" key={person.scholar}>
            <span className="person-photo">
              {person.photo ? (
                <img src={sitePublicPath(`/media/people/${person.photo}.webp`)} alt={person.name} width={112} height={112} loading="lazy" />
              ) : (
                <i aria-hidden="true">{initialsOf(person.name)}</i>
              )}
            </span>
            <h2>{person.name}</h2>
            {person.role && <p className="person-role">{person.role}</p>}
            <p className="person-place">{person.place}</p>
            <details>
              <summary>{person.papers.length === 1 ? "1 paper together" : `${person.papers.length} papers together`}</summary>
              <ul>
                {person.papers.map((paper) => (
                  <li key={paper.title}>
                    <a href={paper.doi} target="_blank" rel="noreferrer">
                      {paper.title}
                    </a>{" "}
                    <span>{paper.year}</span>
                  </li>
                ))}
              </ul>
            </details>
            <a
              className="person-scholar"
              href={`https://scholar.google.com/citations?user=${person.scholar}`}
              target="_blank"
              rel="noreferrer"
              aria-label={`${person.name} on Google Scholar`}
            >
              <SiGooglescholar aria-hidden="true" /> Google Scholar
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}

function ComingSoonPage({ kind }: { kind: string }) {
  return (
    <section className="coming-soon">
      <SeaBanner />
      <div className="coming-icon">
        {kind === "Projects" ? (
          <BriefcaseBusiness />
        ) : (
          <Sparkles />
        )}
      </div>
      <p className="eyebrow">{kind}</p>
      <h1>Coming soon</h1>
      <p>
        This section is being prepared and will be available with the next
        content update.
      </p>
      <Link className="secondary-link" href="/">
        Return home
      </Link>
    </section>
  );
}

function SearchDialog({ onClose }: { onClose: () => void }) {
  const [query, setQuery] = useState("");
  const items = useMemo(
    () => [
      ...primaryNav.map((item) => ({
        title: item.label,
        href: item.href,
        meta: "Page",
      })),
      ...moreNav.map((item) => ({
        title: item.label,
        href: item.href,
        meta: "Page",
      })),
      ...publications.map((publication) => ({
        title: publication.title,
        href: "/publications",
        meta: `${publication.year} · ${publication.venue}`,
      })),
    ],
    [],
  );
  const results = query.trim()
    ? items
        .filter((item) =>
          `${item.title} ${item.meta}`
            .toLowerCase()
            .includes(query.trim().toLowerCase()),
        )
        .slice(0, 8)
    : items.slice(0, 6);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="search-backdrop" role="presentation" onMouseDown={onClose}>
      <div
        className="search-dialog"
        role="dialog"
        aria-modal="true"
        aria-label="Search portfolio"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="search-field">
          <Search size={20} />
          <input
            autoFocus
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search pages and publications"
            aria-label="Search pages and publications"
          />
          <button onClick={onClose} aria-label="Close search">
            <X size={19} />
          </button>
        </div>
        <div className="search-results">
          {results.map((item, index) => (
            <Link href={item.href} key={`${item.title}-${index}`}>
              <div>
                <strong>{item.title}</strong>
                <span>{item.meta}</span>
              </div>
              <ChevronRight size={17} />
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}

export function PortfolioApp({ section = "home" }: { section?: string }) {
  const validSections = [
    "home",
    ...primaryNav.map((item) => item.key),
    ...moreNav.map((item) => item.key),
    "msp-live-frame",
    "flip-clock",
    "mspliveframe",
    "mriframe",
    "finger-frame",
    "pen-app",
    "penapp",
    "data-structures-and-algorithms",
    "news",
    "repositories",
    "books",
    "profiles",
  ];

  const getEffectiveSection = (): SectionKey => {
    let target = section;
    if (typeof window !== "undefined") {
      const pathname = stripSiteBasePath(window.location.pathname).replace(/^\//, "").replace(/\/$/, "");
      const pathSeg = pathname.split("/")[0];
      if (pathname === "teaching/data-structures-and-algorithms") {
        target = "data-structures-and-algorithms";
      }
      if (pathSeg && validSections.includes(pathSeg)) {
        target =
          pathname === "teaching/data-structures-and-algorithms"
            ? "data-structures-and-algorithms"
            : pathSeg;
      }
    }
    return (validSections.includes(target) ? target : "home") as SectionKey;
  };

  const [currentSection, setCurrentSection] = useState<SectionKey>(getEffectiveSection);

  useEffect(() => {
    setCurrentSection(getEffectiveSection());
  }, [section]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const handleLocationChange = () => {
      const pathname = stripSiteBasePath(window.location.pathname).replace(/^\//, "").replace(/\/$/, "");
      const pathSeg = pathname.split("/")[0];
      if (pathname === "teaching/data-structures-and-algorithms") {
        setCurrentSection("data-structures-and-algorithms");
        return;
      }
      if (pathSeg && validSections.includes(pathSeg)) {
        setCurrentSection(pathSeg as SectionKey);
      } else if (!pathSeg) {
        setCurrentSection("home");
      }
    };

    window.addEventListener("popstate", handleLocationChange);
    return () => window.removeEventListener("popstate", handleLocationChange);
  }, []);

  const safeSection = currentSection;
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [searchOpen, setSearchOpen] = useState(false);

  useEffect(() => {
    const stored = window.localStorage.getItem("portfolio-theme");
    const preferredDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
    const initial = stored === "dark" || (!stored && preferredDark) ? "dark" : "light";
    document.documentElement.dataset.theme = initial;
    const frame = window.requestAnimationFrame(() => setTheme(initial));
    return () => window.cancelAnimationFrame(frame);
  }, []);

  useEffect(() => startMotion(document), [safeSection]);

  const toggleTheme = () => {
    const next = theme === "light" ? "dark" : "light";
    setTheme(next);
    document.documentElement.dataset.theme = next;
    window.localStorage.setItem("portfolio-theme", next);
  };

  let content: React.ReactNode;
  switch (safeSection) {
    case "publications":
      content = <PublicationsPage />;
      break;
    case "blog":
      content = <BlogPage />;
      break;
    case "teaching":
      content = <TeachingPage />;
      break;
    case "data-structures-and-algorithms":
      content = <DataStructuresCoursePage />;
      break;
    case "cv":
      content = <CvPage />;
      break;
    case "projects":
      content = <ProjectsPage />;
      break;
    case "sorting-visualizer":
      content = <SortingVisualizer />;
      break;
    case "vision-pen":
      content = <VisionPenPage />;
      break;
    case "filterverse":
      content = <FilterVerseShell />;
      break;
    case "finger-counter":
      content = <FingerCounterPage />;
      break;
    case "posture-coach":
      content = <PostureCoachApp />;
      break;
    case "inkora":
    case "pen-app":
    case "penapp":
      content = <InkoraApp />;
      break;
    case "msp-live-frame":
    case "mspliveframe":
    case "mriframe":
    case "finger-frame":
      content = <MSPLiveFrameApp />;
      break;
    case "flip-clock":
      content = <FlipClockPage />;
      break;
    case "people":
      content = <PeoplePage />;
      break;
    case "game":
      content = <GamePage />;
      break;
    case "daily-mantra":
      content = <DailyMantraPage />;
      break;
    case "bhagwatgita":
      content = <ComingSoonPage kind="Bhagwatgita" />;
      break;
    case "ramayan":
      content = <RamayanPage />;
      break;
    case "quantum-computation":
      content = <ComingSoonPage kind="Quantum Computing" />;
      break;
    case "blockchain":
      content = <BlockchainPage papers={publications.filter((paper) => /block-?chain/i.test(paper.title))} />;
      break;
    case "scholarnova":
    // The first address of the page; dr-mritunjaysp.com sends it on to the new one.
    case "research-calls":
      content = <CallsPage />;
      break;
    case "poems":
      content = <ComingSoonPage kind="Poems" />;
      break;
    case "motivations":
      content = <ComingSoonPage kind="Motivations" />;
      break;
    case "news":
      content = <NewsPage />;
      break;
    case "award-fdp":
      content = <AwardsPage />;
      break;
    case "repositories":
      content = <RepositoriesPage />;
      break;
    case "books":
      content = <BooksPage />;
      break;
    case "profiles":
      content = <ProfilesPage />;
      break;

    default:
      content = <HomePage />;
  }

  return (
    <div className="site-frame">
      <Header
        section={safeSection}
        theme={theme}
        onTheme={toggleTheme}
        onSearch={() => setSearchOpen(true)}
      />
      <main className="site-main" key={safeSection}>{content}</main>
      <SiteFooter krishna={safeSection === "home"} ramayan={safeSection === "ramayan"} />
      {searchOpen && <SearchDialog onClose={() => setSearchOpen(false)} />}
    </div>
  );
}
