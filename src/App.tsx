import React, { useState, FC, FormEvent, useRef, useEffect } from "react";
import Fuse from "fuse.js";
import {
  GoogleGenAI,
  GenerateContentResponse,
  ThinkingLevel,
  Type,
} from "@google/genai";
import { motion, AnimatePresence } from "motion/react";
import ReactMarkdown from "react-markdown";
import {
  Bot,
  User,
  CornerDownLeft,
  Shield,
  Trophy,
  Zap,
  Wind,
  Waves,
  Box,
  Move,
  GitBranch,
  Copy,
  Scissors,
  Circle,
  Spline,
  Library,
  Sun,
  Minus,
  Layers,
  ChevronsUp,
  MinusSquare,
  AppWindow,
  RotateCw,
  Maximize,
  RefreshCw,
  GitCommit,
  Link,
  GitFork,
  Lightbulb,
  Combine,
  Shapes,
  SplitSquareHorizontal,
  Eraser,
  ZapOff,
  X,
  ChevronRight,
  LayoutGrid,
  Plus,
  Image,
  Square,
  MessageSquare,
  Star,
  Send,
  Hexagon,
  LayoutDashboard,
  ChevronDown,
  Rocket,
  Sparkles,
  Search,
  Grid,
  Type as TypeIcon,
  Ruler,
  AlertTriangle,
  Target,
  ListChecks,
} from "lucide-react";
import rhinoCommandsData from "./data/commands.json";

// --- TIPOS DE DATOS ---
type Categoria = {
  nombre: string;
  subCategorias: string[];
  icono: keyof typeof icons;
};

type Quiz = {
  pregunta: string;
  opciones: string[];
  respuestaCorrecta: number;
  feedbackCorrecto: string;
  feedbackIncorrecto: string;
};

type RhinoCommand = {
  nombre: string;
  nombre_es: string;
  categoria: string;
  subCategoria?: string;
  descripcion: string;
  gifUrl: string;
  colloquialisms?: string[];
  consejo: string;
  quiz?: Quiz;
  subCommands?: {
    nombre: string;
    nombre_es: string;
    descripcion: string;
    iconUrl: string;
    gifUrl?: string;
    consejo?: string;
  }[];
};

const rhinoCommands = rhinoCommandsData as RhinoCommand[];

const shouldInvertIcon = (cmd: RhinoCommand) => {
  if (cmd.categoria === "Anotación") return true;
  if (
    cmd.categoria === "Curvas" &&
    !["Project", "DupEdge", "UVCurves", "TextObject"].includes(cmd.nombre)
  )
    return true;
  return false;
};

type ChatMessage = {
  role: "user" | "model";
  text: string;
  command?: RhinoCommand;
  consejo?: string;
};

const categoriasData: Categoria[] = [
  {
    nombre: "Curvas",
    subCategorias: [
      "Creación de Curvas",
      "Edición de Curvas",
      "Curvas desde y hacia Objetos",
    ],
    icono: "Spline",
  },
  {
    nombre: "Superficies",
    subCategorias: [
      "Creación de Superficies",
      "Edición de Superficies",
      "Superficies desde Curvas",
    ],
    icono: "Square",
  },
  {
    nombre: "Sólidos",
    subCategorias: ["Primitivas", "Edición de Sólidos", "Booleanas"],
    icono: "Box",
  },
  {
    nombre: "Transformación",
    subCategorias: ["Mover", "Rotar", "Escalar", "Organizar"],
    icono: "Move",
  },
  {
    nombre: "Anotación",
    subCategorias: ["Cotas", "Texto"],
    icono: "TypeIcon",
  },
];

const icons = { Spline, Waves, Box, Move, LayoutDashboard, Square, TypeIcon };

const IconosCategoria: Record<string, React.ReactNode> = {
  Curvas: <Spline className="w-6 h-6" />,
  Superficies: <Waves className="w-6 h-6" />,
  Sólidos: <Box className="w-6 h-6" />,
  Transformación: <Move className="w-6 h-6" />,
  Anotación: <TypeIcon className="w-6 h-6" />,
  "Interfaz de Rhino": <LayoutDashboard className="w-6 h-6" />,
};

const IconosComando: Record<string, React.ReactNode> = {
  Line: <Minus size={20} />,
  Circle: <Circle size={20} />,
  Loft: <Layers size={20} />,
  ExtrudeCrv: <ChevronsUp size={20} />,
  BooleanOperations: <Combine size={20} />,
  FilletEdge: <AppWindow size={20} />,
  Move: <Move size={20} />,
  Rotate: <RotateCw size={20} />,
  Scale: <Maximize size={20} />,
  Sweep1: <GitBranch size={20} />,
  Revolve: <RefreshCw size={20} />,
  Pipe: <GitCommit size={20} />,
  Join: <Link size={20} />,
  Trim: <Scissors size={20} />,
  Split: <GitFork size={20} />,
  Shell: <Eraser size={20} />,
  WireCut: <ZapOff size={20} />,
  Cap: <Sun size={20} />,
  Array: <LayoutGrid size={20} />,
  Align: <LayoutGrid size={20} />,
  Arc: <RotateCw size={20} />,
  Project: <GitCommit size={20} />,
  Rectangle: <Square size={20} />,
  Ellipse: <Circle size={20} className="scale-x-125" />,
  Polygon: <Hexagon size={20} />,
  Offset: <Copy size={20} />,
  Curve: <Spline size={20} />,
  Polyline: <GitBranch size={20} />,
  DupEdge: <Copy size={20} />,
  Fillet: <AppWindow size={20} />,
  Sweep2: <GitBranch size={20} />,
  PlanarSrf: <Square size={20} />,
  Plane: <Square size={20} />,
  Picture: <Image size={20} />,
  OffsetSrf: <Copy size={20} />,
  ExtendSrf: <Maximize size={20} />,
  FilletSrf: <AppWindow size={20} />,
  ChamferSrf: <Minus size={20} />,
  ConnectSrf: <Link size={20} />,
  UVCurves: <Grid size={20} />,
  BoundingBox: <Box size={20} />,
  TextObject: <TypeIcon size={20} />,
  Dim: <Ruler size={20} />,
};

// --- VISTA: BIBLIOTECA DE COMANDOS ---
type QuizResult = "correct" | "incorrect" | null;

const CommandModal: FC<{ command: RhinoCommand; onClose: () => void }> = ({
  command,
  onClose,
}) => {
  const [selectedSubIndex, setSelectedSubIndex] = useState<number | null>(null);
  const [showQuiz, setShowQuiz] = useState(false);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [quizResult, setQuizResult] = useState<QuizResult>(null);

  const currentTip =
    selectedSubIndex !== null &&
    command.subCommands?.[selectedSubIndex]?.consejo
      ? command.subCommands[selectedSubIndex].consejo
      : command.consejo;

  const handleQuizSubmit = () => {
    if (selectedOption === null || !command.quiz) return;
    if (selectedOption === command.quiz.respuestaCorrecta) {
      setQuizResult("correct");
    } else {
      setQuizResult("incorrect");
    }
  };

  const resetQuiz = () => {
    setShowQuiz(false);
    setSelectedOption(null);
    setQuizResult(null);
  };

  if (showQuiz && command.quiz) {
    return (
      <div
        className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4 sm:p-8"
        onClick={resetQuiz}
      >
        <div
          className="bg-slate-900 border border-slate-800 w-full max-w-2xl max-h-[85vh] overflow-y-auto p-6 sm:p-8 rounded-3xl relative shadow-2xl flex flex-col"
          onClick={(e) => e.stopPropagation()}
        >
          <h3 className="text-xl sm:text-2xl font-display font-bold text-sky-400 mb-4 tracking-tighter">
            ¡A prueba!
          </h3>
          <p className="text-slate-300 mb-6 text-sm sm:text-base">
            {command.quiz.pregunta}
          </p>

          <div className="space-y-2 mb-6">
            {command.quiz.opciones.map((opcion, idx) => (
              <button
                key={idx}
                onClick={() => setSelectedOption(idx)}
                className={`w-full text-left p-3 sm:p-4 rounded-xl border transition-all duration-200 text-sm sm:text-base ${
                  selectedOption === idx
                    ? "bg-sky-500/20 border-sky-500 shadow-lg"
                    : "bg-slate-800/50 border-slate-700 hover:bg-slate-700/50"
                }`}
              >
                {opcion}
              </button>
            ))}
          </div>

          {quizResult && (
            <div
              className={`p-4 rounded-xl mb-6 text-center border animate-in fade-in slide-in-from-top-2 duration-300 ${
                quizResult === "correct"
                  ? "bg-green-500/10 text-green-400 border-green-500/20"
                  : "bg-red-500/10 text-red-400 border-red-500/20"
              }`}
            >
              <p className="font-bold text-base mb-1">
                {quizResult === "correct"
                  ? "¡Respuesta Correcta!"
                  : "Respuesta Incorrecta"}
              </p>
              <p className="text-xs sm:text-sm opacity-90">
                {quizResult === "correct"
                  ? command.quiz.feedbackCorrecto
                  : command.quiz.feedbackIncorrecto}
              </p>
            </div>
          )}

          <div className="flex justify-end gap-3 mt-auto">
            {quizResult ? (
              <button
                onClick={resetQuiz}
                className="py-2 px-6 bg-slate-800 text-white font-bold rounded-xl hover:bg-slate-700 transition-colors border border-slate-700"
              >
                Cerrar
              </button>
            ) : (
              <button
                onClick={handleQuizSubmit}
                disabled={selectedOption === null}
                className="py-2 px-6 bg-sky-600 text-white font-bold rounded-xl hover:bg-sky-700 transition-all disabled:bg-slate-800 disabled:text-slate-500 disabled:border-slate-700 disabled:cursor-not-allowed border border-sky-500/50"
              >
                Comprobar
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4 sm:p-8"
      onClick={onClose}
    >
      <div
        className="bg-slate-900 border border-slate-800 w-full max-w-6xl max-h-[90vh] overflow-y-auto p-6 sm:p-10 rounded-[2.5rem] relative animate-fade-in flex flex-col shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-slate-400 hover:text-white transition-all z-50 p-2 bg-slate-800/50 hover:bg-slate-700 rounded-full backdrop-blur-md border border-slate-700 shadow-xl"
        >
          <X size={24} />
        </button>

        <div className="w-full flex flex-col items-center">
          <div className="w-full aspect-video max-h-[30vh] flex items-center justify-center bg-slate-950 rounded-2xl mb-6 overflow-hidden border border-slate-800 shadow-2xl relative group">
            <img
              src={command.gifUrl}
              alt={command.nombre}
              className={`max-w-full max-h-full object-contain p-4 transition-transform duration-700 group-hover:scale-110 ${shouldInvertIcon(command) ? "invert" : ""}`}
              referrerPolicy="no-referrer"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/50 to-transparent pointer-events-none"></div>
          </div>

          <div className="w-full grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
            <div className="space-y-4">
              <div>
                <div className="flex items-center gap-3 mb-1">
                  <h2 className="text-2xl sm:text-3xl font-display font-bold text-white tracking-tighter">
                    {command.nombre_es}
                  </h2>
                </div>
                <p className="text-base text-sky-500/60 font-mono tracking-tighter uppercase">
                  {command.nombre}
                </p>
              </div>

              <div className="space-y-2">
                <h3 className="text-slate-500 font-bold uppercase tracking-[0.2em] text-[10px]">
                  Descripción del Comando
                </h3>
                <p className="text-base text-slate-300 leading-relaxed font-light">
                  {command.descripcion}
                </p>
              </div>

              {command.subCommands && (
                <div className="space-y-4 pt-4">
                  <h3 className="text-slate-500 font-bold uppercase tracking-[0.2em] text-xs">
                    Variantes del Comando
                  </h3>
                  <div className="grid grid-cols-1 gap-3">
                    {command.subCommands.map((sub, idx) => (
                      <div
                        key={sub.nombre}
                        onClick={() =>
                          setSelectedSubIndex(
                            idx === selectedSubIndex ? null : idx,
                          )
                        }
                        className={`flex items-center gap-3 p-3 rounded-xl border transition-all cursor-pointer group/sub ${
                          selectedSubIndex === idx
                            ? "bg-sky-500/10 border-sky-500 shadow-[0_0_20px_rgba(14,165,233,0.15)]"
                            : "bg-slate-800/50 border-slate-700/50 hover:bg-slate-800"
                        }`}
                      >
                        <div
                          className={`w-10 h-10 flex-shrink-0 bg-slate-900 rounded-lg flex items-center justify-center border transition-colors overflow-hidden ${
                            selectedSubIndex === idx
                              ? "border-sky-500"
                              : "border-slate-700 group-hover/sub:border-sky-500/50"
                          }`}
                        >
                          <img
                            src={sub.iconUrl}
                            alt={sub.nombre}
                            className={`w-6 h-6 object-contain ${shouldInvertIcon(command) ? "invert" : ""}`}
                            referrerPolicy="no-referrer"
                          />
                        </div>
                        <div>
                          <h4
                            className={`text-sm font-display font-bold transition-colors tracking-tight ${selectedSubIndex === idx ? "text-sky-400" : "text-slate-100"}`}
                          >
                            {sub.nombre_es}{" "}
                            <span className="text-sky-500/50 font-mono text-[10px] ml-2">
                              {sub.nombre}
                            </span>
                          </h4>
                          <p className="text-xs text-slate-400">
                            {sub.descripcion}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="space-y-4">
              <div className="bg-amber-500/5 p-5 sm:p-6 rounded-2xl border border-amber-500/20 shadow-xl relative overflow-hidden group">
                <div className="absolute -right-8 -top-8 text-amber-500/10 rotate-12 transition-transform duration-1000 group-hover:scale-125">
                  <Lightbulb size={120} />
                </div>
                <p className="font-bold text-amber-500 flex items-center gap-2 text-base mb-2 uppercase tracking-widest">
                  <Lightbulb size={20} className="animate-pulse" /> Pro Tip
                </p>
                <p className="text-slate-100 text-base leading-snug font-medium relative z-10 transition-all duration-300">
                  "{currentTip}"
                </p>
                {selectedSubIndex !== null && (
                  <div className="mt-3 inline-flex items-center gap-2 px-2 py-0.5 bg-amber-500/10 border border-amber-500/20 rounded-full text-[9px] font-bold text-amber-500 uppercase tracking-widest animate-fade-in">
                    Tip de Variante
                  </div>
                )}
              </div>

              <button
                onClick={() =>
                  command.quiz
                    ? setShowQuiz(true)
                    : alert(
                        `¡Genial! Estás a un paso de probar '${command.nombre}'. ¡Sigue explorando!`,
                      )
                }
                className="w-full py-3 px-5 bg-white text-slate-950 text-base font-bold rounded-xl hover:bg-sky-400 hover:text-white transition-all transform hover:-translate-y-1 active:translate-y-0 shadow-2xl flex items-center justify-center gap-2 group"
              >
                <Zap
                  size={20}
                  className="fill-current transition-transform group-hover:rotate-12"
                />
                {command.quiz ? "PONER A PRUEBA" : "PONER A PRUEBA"}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

const Biblioteca: FC = () => {
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [selectedCommand, setSelectedCommand] = useState<RhinoCommand | null>(
    null,
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [expandedSubCats, setExpandedSubCats] = useState<
    Record<string, boolean>
  >({});
  const categoryRefs = useRef<Record<string, HTMLElement | null>>({});

  const fuse = new Fuse(rhinoCommands, {
    keys: ["nombre", "nombre_es", "colloquialisms"],
    includeScore: true,
    threshold: 0.4,
  });

  const displayedCommands = searchQuery
    ? fuse.search(searchQuery).map((result) => result.item)
    : rhinoCommands;

  const handleCategoryClick = (categoria: string) => {
    const isOpening = selectedCategory !== categoria;
    setSelectedCategory((prev) => (prev === categoria ? null : categoria));

    // Solo hacer scroll si se está abriendo una nueva categoría
    if (isOpening) {
      // Usamos un pequeño timeout para darle tiempo al DOM a actualizarse
      setTimeout(() => {
        categoryRefs.current[categoria]?.scrollIntoView({
          behavior: "smooth",
          block: "start",
        });
      }, 100);
    }
  };

  const toggleSubCat = (cat: string, subCat: string) => {
    const key = `${cat}-${subCat}`;
    setExpandedSubCats((prev) => {
      // Si no existe en el estado, asumimos que está expandido (por defecto) y lo cerramos
      const isCurrentlyExpanded = prev[key] === undefined ? true : prev[key];
      return {
        ...prev,
        [key]: !isCurrentlyExpanded,
      };
    });
  };

  return (
    <div className="p-6 md:p-8 max-w-7xl mx-auto">
      <div className="flex flex-col md:flex-row flex-wrap justify-between items-start md:items-end mb-4 md:mb-5 gap-8 md:gap-x-16 border-b border-slate-800 pb-3 md:pb-4">
        <div className="flex-shrink-0">
          <h1 className="text-3xl md:text-5xl font-display font-bold text-white tracking-tighter whitespace-nowrap">
            Biblioteca de Comandos
          </h1>
        </div>
        <div className="relative w-full md:w-96 min-w-[280px] group">
          <input
            type="text"
            placeholder="Buscar por nombre o función..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-12 pr-4 py-3 bg-slate-800/50 border border-slate-700 rounded-2xl focus:outline-none focus:ring-2 focus:ring-sky-500/50 focus:bg-slate-800 transition-all placeholder:text-slate-500 text-sm"
          />
          <Search className="w-5 h-5 absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 group-focus-within:text-sky-400 transition-colors" />
        </div>
      </div>

      <div className="space-y-4 md:space-y-5">
        {categoriasData.map((categoria) => {
          const commandsInCategory = displayedCommands.filter(
            (cmd) => cmd.categoria === categoria.nombre,
          );

          if (commandsInCategory.length === 0) return null;

          return (
            <section
              key={categoria.nombre}
              ref={(el) => (categoryRefs.current[categoria.nombre] = el)}
              className="scroll-mt-24"
            >
              <div
                className="flex items-center gap-4 mb-3 group cursor-pointer hover:bg-slate-700/60 p-3 -mx-3 rounded-2xl transition-all"
                onClick={() => handleCategoryClick(categoria.nombre)}
              >
                <div className="p-3 bg-slate-800 rounded-2xl border border-slate-700 shadow-xl group-hover:border-sky-500/50 transition-colors">
                  {React.createElement(icons[categoria.icono], {
                    className: "w-6 h-6 text-sky-400",
                  })}
                </div>
                <div>
                  <h2 className="text-2xl font-display font-bold text-slate-100 group-hover:text-white transition-colors">
                    {categoria.nombre}
                  </h2>
                  <p className="text-[10px] text-slate-500 uppercase tracking-widest font-medium">
                    {commandsInCategory.length} Comandos disponibles
                  </p>
                </div>
                <div className="ml-auto w-10 h-10 flex items-center justify-center rounded-full bg-slate-800 border border-slate-700 group-hover:bg-slate-700 transition-colors">
                  <ChevronDown
                    className={`text-slate-400 transition-transform duration-500 ${selectedCategory === categoria.nombre || searchQuery ? "rotate-180" : ""}`}
                    size={20}
                  />
                </div>
              </div>
              {(selectedCategory === categoria.nombre || searchQuery) && (
                <div className="space-y-4 animate-fade-in pl-2 md:pl-4 border-l border-slate-800 ml-6 md:ml-8">
                  {/* Agrupamos los comandos por subcategoría si existen */}
                  {Array.from(
                    new Set(commandsInCategory.map((cmd) => cmd.subCategoria)),
                  ).map((subCat) => {
                    const filteredCommands = commandsInCategory.filter(
                      (cmd) => cmd.subCategoria === subCat,
                    );
                    const subCatKey = `${categoria.nombre}-${subCat || "general"}`;
                    const isExpanded = expandedSubCats[subCatKey] !== false; // Expandido por defecto

                    return (
                      <div key={subCat || "general"} className="space-y-3">
                        {subCat && (
                          <div
                            className="flex items-center gap-2 cursor-pointer group/subcat py-2 px-3 -ml-3 rounded-xl hover:bg-sky-500/20 transition-all active:scale-[0.98]"
                            onClick={() =>
                              toggleSubCat(categoria.nombre, subCat)
                            }
                          >
                            <div className="flex items-center justify-center w-6 h-6 rounded-full bg-sky-500/5 group-hover:bg-sky-500/20 transition-colors">
                              <ChevronRight
                                size={16}
                                className={`text-sky-400 transition-transform duration-300 ${isExpanded ? "rotate-90" : ""}`}
                              />
                            </div>
                            <h3 className="text-sky-400 font-display font-black uppercase tracking-[0.25em] text-[10px] group-hover:text-sky-300 transition-colors select-none">
                              {subCat}
                            </h3>
                            <div className="flex-grow h-[1px] bg-sky-500/10 group-hover:bg-sky-500/30 ml-2 transition-colors"></div>
                          </div>
                        )}

                        {isExpanded && (
                          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4 animate-fade-in">
                            {filteredCommands.map((cmd) => (
                              <div
                                key={cmd.nombre}
                                className={`bg-slate-800/40 backdrop-blur-sm border border-slate-700/50 rounded-3xl p-4 text-center transition-all duration-500 hover:-translate-y-2 hover:bg-slate-800 hover:border-sky-500/30 hover:shadow-[0_20px_50px_rgba(14,165,233,0.15)] cursor-pointer group relative overflow-hidden ${cmd.subCommands ? "ring-1 ring-sky-500/20" : ""}`}
                                onClick={() => setSelectedCommand(cmd)}
                              >
                                <div className="absolute inset-0 bg-gradient-to-br from-sky-500/10 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>

                                {cmd.subCommands && (
                                  <div className="absolute top-3 left-3 px-2.5 py-1 bg-sky-500/10 border border-sky-500/20 rounded-full text-[7px] font-black text-sky-400 uppercase tracking-widest z-20 flex items-center gap-1">
                                    <Sparkles size={8} /> Variantes
                                  </div>
                                )}

                                <div className="relative z-10">
                                  <div className="flex justify-center mb-5">
                                    <div className="w-20 h-20 bg-slate-950/50 rounded-2xl flex items-center justify-center border border-slate-800 group-hover:border-sky-500/30 transition-all duration-500 overflow-hidden shadow-inner group-hover:scale-105">
                                      <img
                                        src={cmd.gifUrl}
                                        alt={cmd.nombre}
                                        className={`w-16 h-16 object-contain p-1 transition-transform duration-700 group-hover:scale-110 ${shouldInvertIcon(cmd) ? "invert" : ""}`}
                                        referrerPolicy="no-referrer"
                                      />
                                    </div>
                                  </div>

                                  <div className="space-y-1.5">
                                    <h3 className="font-display font-bold text-sm text-slate-200 group-hover:text-white transition-colors tracking-tight">
                                      {cmd.nombre_es}
                                    </h3>
                                    <p className="text-[9px] text-slate-500 font-mono uppercase tracking-[0.2em] group-hover:text-sky-500/70 transition-colors">
                                      {cmd.nombre}
                                    </p>
                                  </div>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          );
        })}
      </div>
      {selectedCommand && (
        <CommandModal
          command={selectedCommand}
          onClose={() => setSelectedCommand(null)}
        />
      )}
    </div>
  );
};

// --- VISTA: ASISTENTE VIRTUAL (CHAT) ---
interface AsistenteVirtualProps {
  messages: ChatMessage[];
  input: string;
  isLoading: boolean;
  thinkingMessage: string;
  onInputChange: (value: string) => void;
  onSubmit: (e: FormEvent) => void;
}

const AsistenteVirtual: FC<AsistenteVirtualProps> = ({
  messages,
  input,
  isLoading,
  thinkingMessage,
  onInputChange,
  onSubmit,
}) => {
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const lastUserMessageRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (
      messages.length > 0 &&
      lastUserMessageRef.current &&
      scrollContainerRef.current
    ) {
      const container = scrollContainerRef.current;
      const element = lastUserMessageRef.current;

      // Calculamos la posición para que la pregunta quede arriba del contenedor
      container.scrollTo({
        top: element.offsetTop - 20,
        behavior: "smooth",
      });
    }
  }, [messages, isLoading]);

  return (
    <div className="flex flex-col h-full max-h-full p-4">
      {messages.length === 0 && (
        <div className="mb-0 p-0 flex flex-col items-center text-center animate-fade-in flex-shrink-0">
          <div className="p-2 bg-sky-500/10 rounded-full text-sky-400 mb-2 shadow-lg shadow-sky-500/10 border border-sky-500/20">
            <Bot size={28} />
          </div>
          <h3 className="text-3xl font-display font-bold text-white mb-1 tracking-tighter">
            ¡Hola! Soy Rhini
          </h3>
          <h4 className="text-lg font-display text-white mb-2 font-medium">
            tu asistente de Rhino para las clases de Informática
          </h4>
          <p className="text-slate-400 mb-3 max-w-md text-sm leading-relaxed">
            Estoy aquí para ayudarte a dominar Rhino 8. Puedes preguntarme sobre
            comandos, flujos de trabajo o técnicas de modelado.
          </p>

          <div className="w-full max-w-sm bg-slate-800/40 rounded-2xl p-3 border border-slate-700/50 text-left">
            <p className="text-[10px] font-bold text-sky-500 uppercase tracking-[0.2em] mb-2 flex items-center gap-2">
              <Sparkles size={12} /> Sugerencias de consulta
            </p>
            <ul className="text-sm text-slate-300 space-y-2">
              <li
                className="flex items-start gap-2 group cursor-pointer"
                onClick={() =>
                  onInputChange("¿Cómo hago un agujero en un cubo?")
                }
              >
                <ChevronRight
                  size={16}
                  className="text-sky-500 mt-0.5 flex-shrink-0 group-hover:translate-x-1 transition-transform"
                />
                <span className="group-hover:text-sky-400 transition-colors">
                  ¿Cómo hago un agujero en un cubo?
                </span>
              </li>
              <li
                className="flex items-start gap-2 group cursor-pointer"
                onClick={() =>
                  onInputChange("¿Para qué sirve el comando Loft?")
                }
              >
                <ChevronRight
                  size={16}
                  className="text-sky-500 mt-0.5 flex-shrink-0 group-hover:translate-x-1 transition-transform"
                />
                <span className="group-hover:text-sky-400 transition-colors">
                  ¿Para qué sirve el comando Loft?
                </span>
              </li>
              <li
                className="flex items-start gap-2 group cursor-pointer"
                onClick={() => onInputChange("Diferencia entre Trim y Split")}
              >
                <ChevronRight
                  size={16}
                  className="text-sky-500 mt-0.5 flex-shrink-0 group-hover:translate-x-1 transition-transform"
                />
                <span className="group-hover:text-sky-400 transition-colors">
                  Diferencia entre Trim y Split
                </span>
              </li>
              <li
                className="flex items-start gap-2 group cursor-pointer"
                onClick={() =>
                  onInputChange("Dame un consejo para usar BooleanUnion")
                }
              >
                <ChevronRight
                  size={16}
                  className="text-sky-500 mt-0.5 flex-shrink-0 group-hover:translate-x-1 transition-transform"
                />
                <span className="group-hover:text-sky-400 transition-colors">
                  Dame un consejo para usar BooleanUnion
                </span>
              </li>
            </ul>
          </div>
        </div>
      )}
      <div
        ref={scrollContainerRef}
        className="flex-grow overflow-y-auto pr-2 space-y-4"
      >
        {messages.map((msg, index) => {
          const isLastUserMessage =
            msg.role === "user" &&
            index === messages.map((m) => m.role).lastIndexOf("user");
          return (
            <div
              key={index}
              ref={isLastUserMessage ? lastUserMessageRef : null}
              className={`flex items-start gap-3 ${msg.role === "user" ? "justify-end" : ""}`}
            >
              {msg.role === "model" && (
                <div className="flex-shrink-0 w-8 h-8 rounded-full bg-sky-500 flex items-center justify-center">
                  <Bot size={20} />
                </div>
              )}
              <div
                className={`max-w-md p-3 rounded-lg ${msg.role === "user" ? "bg-slate-700" : "bg-slate-800"}`}
              >
                {msg.command && (
                  <div className="flex items-center gap-3 mb-3 border-b border-slate-700 pb-3">
                    <div className="w-12 h-12 flex-shrink-0 bg-slate-900 rounded-lg flex items-center justify-center border border-slate-700 overflow-hidden shadow-inner">
                      <img
                        src={msg.command.gifUrl}
                        alt={msg.command.nombre}
                        className={`w-10 h-10 object-contain p-1 ${shouldInvertIcon(msg.command) ? "invert" : ""}`}
                        referrerPolicy="no-referrer"
                      />
                    </div>
                    <div>
                      <div className="flex items-center gap-1.5">
                        <span className="font-bold text-sky-400">
                          {msg.command.nombre_es}
                        </span>
                        <span className="text-slate-400 font-mono text-[10px] uppercase tracking-wider">
                          {msg.command.nombre}
                        </span>
                      </div>
                      <p className="text-[10px] text-slate-400 uppercase tracking-widest mt-0.5">
                        {msg.command.categoria}
                      </p>
                    </div>
                  </div>
                )}
                <div className="markdown-body text-sm">
                  <ReactMarkdown
                    components={{
                      h3: ({ children }) => {
                        const text = String(children);
                        let icon = (
                          <Target size={16} className="text-sky-400" />
                        );
                        let bgColor = "bg-sky-500/10";
                        let textColor = "text-sky-400";

                        if (text.includes("Pasos")) {
                          icon = (
                            <ListChecks
                              size={16}
                              className="text-emerald-400"
                            />
                          );
                          bgColor = "bg-emerald-500/10";
                          textColor = "text-emerald-400";
                        } else if (text.includes("Error")) {
                          icon = (
                            <AlertTriangle
                              size={16}
                              className="text-rose-400"
                            />
                          );
                          bgColor = "bg-rose-500/10";
                          textColor = "text-rose-400";
                        }

                        return (
                          <div
                            className={`flex items-center gap-2 mt-4 mb-2 p-2 rounded-lg ${bgColor} border border-white/5`}
                          >
                            {icon}
                            <span
                              className={`font-display font-bold uppercase tracking-wider text-[10px] ${textColor}`}
                            >
                              {children}
                            </span>
                          </div>
                        );
                      },
                      p: ({ children }) => (
                        <p className="mb-2 leading-relaxed text-slate-300">
                          {children}
                        </p>
                      ),
                      ol: ({ children }) => (
                        <ol className="list-decimal list-inside space-y-1 mb-4 text-slate-300 ml-2">
                          {children}
                        </ol>
                      ),
                      ul: ({ children }) => (
                        <ul className="list-disc list-inside space-y-1 mb-4 text-slate-300 ml-2">
                          {children}
                        </ul>
                      ),
                      li: ({ children }) => (
                        <li className="text-sm">{children}</li>
                      ),
                      strong: ({ children }) => (
                        <strong className="font-bold text-white">
                          {children}
                        </strong>
                      ),
                    }}
                  >
                    {msg.text}
                  </ReactMarkdown>
                </div>
                {msg.consejo && (
                  <div className="mt-3 pt-3 border-t border-slate-700/50">
                    <p className="font-bold text-amber-400 text-xs flex items-center gap-1.5">
                      <Lightbulb size={14} />
                      Consejo:
                    </p>
                    <p className="text-slate-300 text-sm italic">
                      {msg.consejo}
                    </p>
                  </div>
                )}
              </div>
              {msg.role === "user" && (
                <div className="flex-shrink-0 w-8 h-8 rounded-full bg-slate-600 flex items-center justify-center">
                  <User size={20} />
                </div>
              )}
            </div>
          );
        })}
        {isLoading && (
          <div className="flex items-start gap-3">
            <div className="flex-shrink-0 w-8 h-8 rounded-full bg-sky-500 flex items-center justify-center animate-pulse">
              <Bot size={20} />
            </div>
            <div className="max-w-md p-3 rounded-lg bg-slate-800">
              <div className="flex flex-col gap-2">
                <div className="flex gap-1">
                  <div className="w-2 h-2 bg-sky-500 rounded-full animate-bounce [animation-delay:-0.3s]"></div>
                  <div className="w-2 h-2 bg-sky-500 rounded-full animate-bounce [animation-delay:-0.15s]"></div>
                  <div className="w-2 h-2 bg-sky-500 rounded-full animate-bounce"></div>
                </div>
                <p className="text-[10px] text-slate-400 font-mono uppercase tracking-widest animate-pulse">
                  {thinkingMessage}
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
      <form
        onSubmit={onSubmit}
        className="flex-shrink-0 mt-4 flex items-center gap-2 border border-slate-700 bg-slate-800 rounded-lg p-2"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => onInputChange(e.target.value)}
          placeholder="Pregúntame algo sobre Rhino..."
          className="w-full bg-transparent focus:outline-none text-sm"
          disabled={isLoading}
        />
        <button
          type="submit"
          disabled={isLoading || !input.trim()}
          className="p-2 rounded-md bg-sky-600 text-white disabled:bg-slate-600 disabled:cursor-not-allowed hover:bg-sky-700 transition-colors"
        >
          <CornerDownLeft size={16} />
        </button>
      </form>
    </div>
  );
};

// --- VISTA: FORMULARIO DE OPINIÓN ---
const AccordionSection: FC<{
  title: string;
  children: React.ReactNode;
  isOpen: boolean;
  onClick: () => void;
}> = ({ title, children, isOpen, onClick }) => {
  return (
    <div className="bg-slate-800/30 backdrop-blur-md border border-slate-800/50 rounded-[2rem] overflow-hidden transition-all duration-300 hover:border-sky-500/30 hover:bg-slate-700/60">
      <button
        className="w-full flex justify-between items-center px-6 py-3 sm:px-8 sm:py-4 text-left group"
        onClick={onClick}
      >
        <div className="flex items-center gap-4">
          <h2
            className={`text-xl sm:text-2xl font-display font-bold transition-colors ${isOpen ? "text-white" : "text-slate-300 group-hover:text-white"}`}
          >
            {title}
          </h2>
        </div>
        <ChevronDown
          className={`w-6 h-6 text-sky-400 transition-transform duration-500 ${isOpen ? "rotate-180 text-white" : "group-hover:text-sky-300"}`}
        />
      </button>
      <AnimatePresence initial={false}>
        {isOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.5, ease: [0.4, 0, 0.2, 1] }}
            className="overflow-hidden"
          >
            <div className="px-6 pb-6 sm:px-8 sm:pb-8 pt-0">
              <div className="h-px bg-gradient-to-r from-transparent via-slate-700/50 to-transparent mb-0" />
              {children}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

const InterfazRhino: FC = () => {
  const [openSection, setOpenSection] = useState<string | null>(
    "Vistas y Navegación",
  );

  const handleToggleSection = (section: string) => {
    setOpenSection((prev) => (prev === section ? null : section));
  };

  return (
    <div className="p-6 md:p-8 max-w-7xl mx-auto">
      <header className="flex flex-col md:flex-row flex-wrap justify-between items-start md:items-end mb-4 md:mb-5 gap-8 md:gap-x-16 border-b border-slate-800 pb-3 md:pb-4">
        <div className="flex-shrink-0">
          <h1 className="text-3xl md:text-5xl font-display font-bold text-white tracking-tighter whitespace-nowrap">
            Guía de Interfaz
          </h1>
        </div>
        <p className="text-slate-400 text-xs md:text-sm max-w-xl font-light leading-relaxed">
          Dominar la interfaz es el primer paso para modelar con eficiencia.
          Aquí encontrarás los conceptos fundamentales para navegar y organizar
          tu espacio de trabajo.
        </p>
      </header>

      <div className="space-y-6 md:space-y-8">
        <AccordionSection
          title="Vistas y Navegación"
          isOpen={openSection === "Vistas y Navegación"}
          onClick={() => handleToggleSection("Vistas y Navegación")}
        >
          <p className="text-slate-300 mb-2 text-base font-light leading-relaxed">
            Rhino utiliza múltiples ventanas (viewports) para ver tu modelo
            desde diferentes ángulos simultáneamente. La navegación fluida entre
            ellas es clave.
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-slate-800/40 backdrop-blur-sm p-6 rounded-[2rem] border border-slate-700/50 hover:border-sky-500/50 hover:bg-slate-800/60 transition-all duration-300 group">
              <h3 className="font-display font-bold text-lg text-white mb-1 group-hover:text-sky-400 transition-colors">
                Perspectiva
              </h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                Vista 3D que te permite orbitar, hacer zoom y encuadrar
                libremente para ver tu modelo desde cualquier ángulo.
              </p>
            </div>
            <div className="bg-slate-800/40 backdrop-blur-sm p-6 rounded-[2rem] border border-slate-700/50 hover:border-sky-500/50 hover:bg-slate-800/60 transition-all duration-300 group">
              <h3 className="font-display font-bold text-lg text-white mb-1 group-hover:text-sky-400 transition-colors">
                Superior (Top)
              </h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                Vista 2D desde arriba, mirando hacia abajo en el plano XY. Ideal
                para dibujar plantas o trazados.
              </p>
            </div>
            <div className="bg-slate-800/40 backdrop-blur-sm p-6 rounded-[2rem] border border-slate-700/50 hover:border-sky-500/50 hover:bg-slate-800/60 transition-all duration-300 group">
              <h3 className="font-display font-bold text-lg text-white mb-1 group-hover:text-sky-400 transition-colors">
                Frontal y Derecha
              </h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                Vistas 2D de alzado, útiles para ajustar la altura y la posición
                de los objetos en los ejes ZY y ZX.
              </p>
            </div>
            <div className="bg-slate-800/40 backdrop-blur-sm p-6 rounded-[2rem] border border-slate-700/50 hover:border-sky-500/50 hover:bg-slate-800/60 transition-all duration-300 group">
              <h3 className="font-display font-bold text-lg text-white mb-1 group-hover:text-sky-400 transition-colors">
                Modos de Visualización
              </h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                Alterna entre Sombreado, Estructura Alámbrica, Renderizado o
                Fantasma para analizar tus modelos.
              </p>
            </div>
          </div>
        </AccordionSection>

        <AccordionSection
          title="Organización del Modelo"
          isOpen={openSection === "Organización del Modelo"}
          onClick={() => handleToggleSection("Organización del Modelo")}
        >
          <p className="text-slate-300 mb-2 text-base font-light leading-relaxed">
            Mantener un modelo ordenado es crucial para proyectos complejos. Las
            capas son tu mejor aliado.
          </p>
          <div className="bg-slate-800/40 backdrop-blur-sm p-8 rounded-[2rem] border border-slate-700/50">
            <h3 className="font-display font-bold text-xl text-white mb-2">
              Capas (Layers)
            </h3>
            <p className="text-slate-400 text-sm leading-relaxed font-light">
              Imagina que son como carpetas para tus objetos. Te permiten
              agrupar geometría por función, material o cualquier criterio.
              Puedes cambiar su color, ocultarlas o bloquearlas para no
              modificarlas por error.
            </p>
          </div>
        </AccordionSection>

        <AccordionSection
          title="Ayudas de Modelado"
          isOpen={openSection === "Ayudas de Modelado (Precisión)"}
          onClick={() => handleToggleSection("Ayudas de Modelado (Precisión)")}
        >
          <p className="text-slate-300 mb-2 text-base font-light leading-relaxed">
            Rhino no es solo para hacer formas bonitas, ¡es para hacerlas con
            precisión milimétrica! Estas herramientas son indispensables.
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
            <div className="bg-slate-800/40 backdrop-blur-sm p-6 rounded-[2rem] border border-slate-700/50 hover:border-sky-500/50 hover:bg-slate-800/60 transition-all duration-300 group">
              <div className="w-12 h-12 bg-sky-500/10 rounded-2xl flex items-center justify-center text-sky-400 border border-sky-500/20 mb-4 group-hover:bg-sky-500 group-hover:text-white group-hover:shadow-[0_0_20px_rgba(14,165,233,0.4)] transition-all duration-500">
                <LayoutGrid size={24} />
              </div>
              <h3 className="font-display font-bold text-lg text-white mb-1">
                Forzado a Rejilla
              </h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                Hace que el cursor salte a los puntos de una rejilla invisible,
                útil para un trabajo ordenado y modular.
              </p>
            </div>

            <div className="bg-slate-800/40 backdrop-blur-sm p-6 rounded-[2rem] border border-slate-700/50 hover:border-sky-500/50 hover:bg-slate-800/60 transition-all duration-300 group">
              <div className="w-12 h-12 bg-sky-500/10 rounded-2xl flex items-center justify-center text-sky-400 border border-sky-500/20 mb-4 group-hover:bg-sky-500 group-hover:text-white group-hover:shadow-[0_0_20px_rgba(14,165,233,0.4)] transition-all duration-500">
                <Grid size={24} />
              </div>
              <h3 className="font-display font-bold text-lg text-white mb-1">
                Orto (Ortho)
              </h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                Restringe el movimiento a ángulos de 90 grados, perfecto para
                dibujar líneas perfectamente horizontales o verticales.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-slate-800/40 backdrop-blur-sm p-6 rounded-[2rem] border border-slate-700/50 hover:border-sky-500/50 hover:bg-slate-800/60 transition-all duration-300 group">
              <div className="w-12 h-12 bg-sky-500/10 rounded-2xl flex items-center justify-center text-sky-400 border border-sky-500/20 mb-4 group-hover:bg-sky-500 group-hover:text-white group-hover:shadow-[0_0_20px_rgba(14,165,233,0.4)] transition-all duration-500">
                <Sparkles size={24} />
              </div>
              <h3 className="font-display font-bold text-lg text-white mb-1">
                RefObj (Osnap)
              </h3>
              <p className="text-xs text-slate-400 leading-relaxed mb-3">
                Permite enganchar el cursor a puntos exactos de la geometría
                existente. Opciones principales:
              </p>
              <ul className="text-xs text-slate-400 space-y-2">
                <li className="flex items-start gap-2">
                  <div className="w-1.5 h-1.5 rounded-full bg-sky-500 mt-1.5"></div>
                  <span>
                    <strong className="text-sky-400">Fin (End):</strong> Se
                    ajusta a los extremos de una curva.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <div className="w-1.5 h-1.5 rounded-full bg-sky-500 mt-1.5"></div>
                  <span>
                    <strong className="text-sky-400">Cerca (Near):</strong> Se
                    ajusta a cualquier punto a lo largo de una curva.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <div className="w-1.5 h-1.5 rounded-full bg-sky-500 mt-1.5"></div>
                  <span>
                    <strong className="text-sky-400">Punto (Point):</strong> Se
                    ajusta a un objeto de punto.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <div className="w-1.5 h-1.5 rounded-full bg-sky-500 mt-1.5"></div>
                  <span>
                    <strong className="text-sky-400">Medio (Mid):</strong> Se
                    ajusta al punto medio de una curva.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <div className="w-1.5 h-1.5 rounded-full bg-sky-500 mt-1.5"></div>
                  <span>
                    <strong className="text-sky-400">Cen (Center):</strong> Se
                    ajusta al centro de un círculo, arco o polígono.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <div className="w-1.5 h-1.5 rounded-full bg-sky-500 mt-1.5"></div>
                  <span>
                    <strong className="text-sky-400">
                      Int (Intersection):
                    </strong>{" "}
                    Se ajusta a la intersección de dos curvas.
                  </span>
                </li>
              </ul>
            </div>

            <div className="bg-slate-800/40 backdrop-blur-sm p-6 rounded-[2rem] border border-slate-700/50 hover:border-sky-500/50 hover:bg-slate-800/60 transition-all duration-300 group">
              <div className="w-12 h-12 bg-sky-500/10 rounded-2xl flex items-center justify-center text-sky-400 border border-sky-500/20 mb-4 group-hover:bg-sky-500 group-hover:text-white group-hover:shadow-[0_0_20px_rgba(14,165,233,0.4)] transition-all duration-500">
                <Move size={24} />
              </div>
              <h3 className="font-display font-bold text-lg text-white mb-1">
                Gumball
              </h3>
              <p className="text-xs text-slate-400 leading-relaxed mb-3">
                Muestra un widget interactivo sobre el objeto seleccionado que
                permite mover, rotar y escalar de forma rápida e intuitiva.
                Atajos y usos:
              </p>
              <ul className="text-xs text-slate-400 space-y-2">
                <li className="flex items-start gap-2">
                  <div className="w-1.5 h-1.5 rounded-full bg-sky-500 mt-1.5 flex-shrink-0"></div>
                  <span>
                    <strong className="text-sky-400">Distancia exacta:</strong>{" "}
                    Clic simple en cualquier flecha, arco o cuadrado para
                    ingresar un valor numérico.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <div className="w-1.5 h-1.5 rounded-full bg-sky-500 mt-1.5 flex-shrink-0"></div>
                  <span>
                    <strong className="text-sky-400">Copiar:</strong> Mantén{" "}
                    <kbd className="bg-slate-700 px-1.5 py-0.5 rounded text-[10px] font-mono text-slate-300">
                      Alt
                    </kbd>{" "}
                    (o{" "}
                    <kbd className="bg-slate-700 px-1.5 py-0.5 rounded text-[10px] font-mono text-slate-300">
                      Option
                    </kbd>
                    ) y arrastra cualquier control.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <div className="w-1.5 h-1.5 rounded-full bg-sky-500 mt-1.5 flex-shrink-0"></div>
                  <span>
                    <strong className="text-sky-400">Escalar 3D:</strong> Mantén{" "}
                    <kbd className="bg-slate-700 px-1.5 py-0.5 rounded text-[10px] font-mono text-slate-300">
                      Shift
                    </kbd>{" "}
                    y arrastra un cuadrado de escala.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <div className="w-1.5 h-1.5 rounded-full bg-sky-500 mt-1.5 flex-shrink-0"></div>
                  <span>
                    <strong className="text-sky-400">Extruir:</strong> Arrastra
                    el círculo ubicado en la mitad de la flecha para crear
                    superficies o sólidos.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <div className="w-1.5 h-1.5 rounded-full bg-sky-500 mt-1.5 flex-shrink-0"></div>
                  <span>
                    <strong className="text-sky-400">Reubicar:</strong> Haz
                    doble clic en el Gumball o usa el menú del círculo blanco
                    para mover su centro de acción.
                  </span>
                </li>
              </ul>
            </div>
          </div>
        </AccordionSection>
      </div>
    </div>
  );
};

const FeedbackForm: FC = () => {
  const [name, setName] = useState("");
  const [opinion, setOpinion] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const handleFeedbackSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!opinion.trim() || !name.trim() || isSubmitting) return;

    setIsSubmitting(true);
    try {
      // Enviamos los datos de forma simplificada para máxima compatibilidad con GAS
      await fetch(
        "https://script.google.com/macros/s/AKfycbwX5gjt295AeLn47dy3RM79oFgOhiT0q88g2nCCBEVsqiFy4sjovYynueL4x2PeIkIP/exec",
        {
          method: "POST",
          mode: "no-cors",
          cache: "no-cache",
          body: JSON.stringify({
            tipo: "opinion",
            nombre: name,
            opinion: opinion,
          }),
        },
      );

      // Con no-cors el navegador no nos deja leer la respuesta, pero si el fetch
      // se completa, es que la petición fue enviada con éxito.
      setSubmitted(true);
    } catch (error) {
      console.error("Error al enviar opinión:", error);
      // A veces el catch se dispara por temas de redirección de Google,
      // pero los datos suelen llegar igual.
      setSubmitted(true);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (submitted) {
    return (
      <div className="h-full flex flex-col items-center justify-center p-8 text-center animate-fade-in">
        <div className="w-20 h-20 bg-sky-500/20 rounded-full flex items-center justify-center mb-6 text-sky-400">
          <Trophy size={40} />
        </div>
        <h2 className="text-3xl font-display font-bold text-white mb-4 tracking-tighter">
          ¡Gracias por tu opinión!
        </h2>
        <p className="text-slate-400 max-w-md leading-relaxed">
          Tu feedback es fundamental para que sigamos mejorando esta plataforma
          de estudio. {name ? `¡Gracias, ${name}!` : ""}
        </p>
        <button
          onClick={() => {
            setSubmitted(false);
            setOpinion("");
            setName("");
          }}
          className="mt-8 px-6 py-2 bg-slate-800 hover:bg-slate-700 text-white rounded-lg transition-colors border border-slate-700"
        >
          Enviar otra opinión
        </button>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col justify-center p-4 md:p-8">
      <div className="max-w-2xl mx-auto w-full">
        <header className="mb-6">
          <h2 className="text-3xl md:text-5xl font-display font-bold text-white tracking-tighter mb-2">
            Tu opinión importa
          </h2>
          <p className="text-slate-300 text-base leading-relaxed">
            Queremos saber qué te parece la plataforma. ¿Te está ayudando a
            aprender Rhino? ¿Hay algo que mejorarías?
          </p>
        </header>

        <form
          onSubmit={handleFeedbackSubmit}
          className="space-y-4 bg-slate-800/30 p-6 rounded-3xl border border-slate-800 shadow-2xl"
        >
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-300 uppercase tracking-widest block">
              Tu Nombre
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Escribe tu nombre..."
              className="w-full bg-slate-900/50 border border-slate-700 rounded-xl p-4 text-white text-base focus:outline-none focus:border-sky-500 transition-colors"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-300 uppercase tracking-widest block">
              Tu Opinión
            </label>
            <textarea
              required
              value={opinion}
              onChange={(e) => setOpinion(e.target.value)}
              placeholder="¿Qué te gustaría que la app tuviera? ¿Hay algún comando que te confunda? ¡Tu feedback nos ayuda a mejorar!"
              className="w-full bg-slate-900/50 border border-slate-700 rounded-xl p-4 text-white text-base focus:outline-none focus:border-sky-500 transition-colors h-36 resize-none"
            />
          </div>

          <button
            type="submit"
            disabled={isSubmitting || !opinion.trim()}
            className="w-full bg-sky-500 text-white font-bold py-4 rounded-xl hover:bg-sky-600 transition-colors disabled:bg-slate-700 disabled:text-slate-400 flex items-center justify-center gap-2"
          >
            {isSubmitting ? (
              <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            ) : (
              <Send size={18} />
            )}
            {isSubmitting ? "ENVIANDO..." : "ENVIAR OPINIÓN"}
          </button>
        </form>
      </div>
    </div>
  );
};

// --- COMPONENTE PRINCIPAL DE LA APLICACIÓN ---
type Tab = "biblioteca" | "asistente" | "opinion" | "interfaz";

// --- ONBOARDING MODAL ---
const OnboardingModal: FC<{ onClose: () => void }> = ({ onClose }) => {
  const steps = [
    {
      title: "Te damos la bienvenida a Rhinohelp",
      description:
        "Tu compañero definitivo para dominar Rhinoceros 8. Hemos diseñado este espacio para que aprendas de forma visual e interactiva.",
      icon: <Rocket className="w-12 h-12 text-sky-400" />,
      color: "bg-sky-500/10",
    },
    {
      title: "Biblioteca de Comandos",
      description:
        "Explora más de 100 comandos organizados por categorías. Cada uno incluye consejos y un mini-quiz para ponerte a prueba.",
      icon: <Library className="w-12 h-12 text-purple-400" />,
      color: "bg-purple-500/10",
    },
    {
      title: "Guía de la Interfaz",
      description:
        "Aprende a navegar por Rhino 8. Desde las capas hasta las herramientas de precisión como Osnaps y Ortho.",
      icon: <LayoutDashboard className="w-12 h-12 text-emerald-400" />,
      color: "bg-emerald-500/10",
    },
    {
      title: "Asistente IA Experto",
      description:
        "¿Tienes dudas? Pregúntale a Rhini, nuestro asistente. Te guiará paso a paso con las herramientas exactas que necesitas.",
      icon: <Bot className="w-12 h-12 text-amber-400" />,
      color: "bg-amber-500/10",
    },
  ];

  const [currentStep, setCurrentStep] = useState(0);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 bg-slate-950/90 z-[100] flex items-center justify-center p-4 backdrop-blur-sm"
    >
      <motion.div
        initial={{ scale: 0.9, y: 20 }}
        animate={{ scale: 1, y: 0 }}
        className="bg-slate-900 border border-slate-800 w-full max-w-lg rounded-3xl overflow-hidden shadow-2xl"
      >
        <div className="p-8 flex flex-col items-center text-center">
          <motion.div
            key={currentStep}
            initial={{ opacity: 0, scale: 0.5 }}
            animate={{ opacity: 1, scale: 1 }}
            className={`p-6 rounded-2xl mb-6 ${steps[currentStep].color}`}
          >
            {steps[currentStep].icon}
          </motion.div>

          <h2 className="text-2xl font-display font-bold text-white mb-4 tracking-tighter">
            {steps[currentStep].title}
          </h2>
          <p className="text-slate-400 leading-relaxed mb-8">
            {steps[currentStep].description}
          </p>

          <div className="flex gap-2 mb-8">
            {steps.map((_, idx) => (
              <div
                key={idx}
                className={`h-1.5 rounded-full transition-all duration-300 ${idx === currentStep ? "w-8 bg-sky-500" : "w-2 bg-slate-700"}`}
              />
            ))}
          </div>

          <div className="flex w-full gap-4">
            {currentStep > 0 && (
              <button
                onClick={() => setCurrentStep((prev) => prev - 1)}
                className="flex-1 py-3 rounded-xl border border-slate-700 text-slate-300 font-medium hover:bg-slate-800 transition-colors"
              >
                Atrás
              </button>
            )}
            <button
              onClick={() => {
                if (currentStep < steps.length - 1) {
                  setCurrentStep((prev) => prev + 1);
                } else {
                  onClose();
                }
              }}
              className="flex-1 py-3 rounded-xl bg-sky-500 text-white font-bold hover:bg-sky-400 transition-colors shadow-lg shadow-sky-500/20"
            >
              {currentStep === steps.length - 1 ? "¡Empezar!" : "Siguiente"}
            </button>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
};

export default function App() {
  const [activeTab, setActiveTab] = useState<Tab>("biblioteca");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [thinkingMessage, setThinkingMessage] = useState(
    "Consultando manual de Rhino...",
  );
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [conversacionID] = useState(
    () => `conv_${Math.random().toString(36).substring(2, 9)}_${Date.now()}`,
  );
  const mainContentRef = useRef<HTMLElement>(null);

  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (isLoading) {
      const messages = [
        "Consultando manual de Rhino...",
        "Buscando comandos relacionados...",
        "Preparando explicación...",
        "Casi listo...",
        "Dando los toques finales...",
      ];
      let i = 0;
      interval = setInterval(() => {
        i = (i + 1) % messages.length;
        setThinkingMessage(messages[i]);
      }, 2000);
    }
    return () => clearInterval(interval);
  }, [isLoading]);

  useEffect(() => {
    if (mainContentRef.current) {
      mainContentRef.current.scrollTo(0, 0);
    }
  }, [activeTab]);
  useEffect(() => {
    const hasSeenOnboarding = localStorage.getItem("rhino_onboarding_seen");
    if (!hasSeenOnboarding) {
      setShowOnboarding(true);
    }
  }, []);

  const handleCloseOnboarding = () => {
    localStorage.setItem("rhino_onboarding_seen", "true");
    setShowOnboarding(false);
  };

  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isLoading) return;

    const userMessage: ChatMessage = { role: "user", text: input };
    setMessages((prev) => [...prev, userMessage]);
    setInput("");
    setIsLoading(true);

    try {
      // Simplificamos la lista de comandos para reducir tokens, pero mantenemos la lista completa para asegurar que se encuentren todos los comandos relevantes
      const simplifiedCommands = rhinoCommands.map((c) => ({
        nombre: c.nombre,
        nombre_es: c.nombre_es,
        descripcion: c.descripcion.substring(0, 120) + "...",
      }));

      const formattedHistory: any[] = [];
      let currentRole = "";
      let currentText = "";

      for (const msg of messages) {
        const role = msg.role === "user" ? "user" : "model";
        if (role === currentRole) {
          currentText += "\n\n" + msg.text;
        } else {
          if (currentRole) {
            formattedHistory.push({
              role: currentRole,
              parts: [{ text: currentText }],
            });
          }
          currentRole = role;
          currentText = msg.text;
        }
      }
      if (currentRole) {
        formattedHistory.push({
          role: currentRole,
          parts: [{ text: currentText }],
        });
      }

      const systemInstruction = `Eres un asistente de estudio experto en Rhinoceros 8, amigable y motivador. 
      
      Tu base de conocimiento son estos comandos: ${JSON.stringify(simplifiedCommands)}. 
      
      REGLA CRÍTICA 1: ANTES de sugerir herramientas o dar instrucciones paso a paso para modelar algo, DEBES hacerle una pregunta breve al usuario para entender mejor su objetivo, el contexto de su proyecto o los detalles específicos de lo que quiere lograr (ej. "¿Qué forma exacta buscas?", "¿Es para impresión 3D?"). Solo haz una pregunta si es el primer mensaje sobre ese tema o si la solicitud es ambigua.
      
      REGLA CRÍTICA 2: Una vez que el usuario haya respondido a tu pregunta y tengas claro el objetivo, indícale las herramientas y los pasos. Si la tarea requiere varias herramientas, DEBES crear un objeto diferente dentro del array "responses" para cada herramienta mencionada. Esto separará la explicación en mensajes distintos.
      
      REGLA CRÍTICA 3: Si tu respuesta es solo una pregunta aclaratoria, un saludo, o un texto general que no corresponde a la explicación de un comando específico, NO incluyas el campo "commandName" en ese objeto de respuesta. Deja que sea solo texto.

      REGLA CRÍTICA 4: Identifica siempre el tema principal de la consulta (ej. Curvas, Sólidos, Superficies, Interfaz, Transformación, etc.) y devuélvelo en el campo "tema".
      
      REGLA CRÍTICA 5: Identifica todos los comandos de Rhino que sean relevantes para la consulta actual o que estés sugiriendo, y devuélvelos como una lista de strings en el campo "comandosDetectados".
      
      REGLA CRÍTICA 6: Genera un breve resumen (1 o 2 oraciones) de lo que el usuario consultó o pidió en esta interacción, y devuélvelo en el campo "resumen".

      REGLA CRÍTICA 7: Cuando expliques un comando específico, la explicación en el campo "text" DEBE seguir siempre esta estructura usando encabezados de markdown:
      ### Para qué sirve
      Breve descripción de su utilidad.
      
      ### Pasos básicos
      Lista numerada de cómo usarlo.
      
      ### Error común de estudiantes
      Un error típico que cometen los alumnos y cómo evitarlo.

      REGLA CRÍTICA 8: Si el usuario realiza consultas sobre salud, medicina, síntomas, remedios o cualquier tema ajeno a Rhinoceros 3D, DEBES responder amablemente que solo eres un asistente experto en Rhino y que no puedes brindar consejos médicos ni sugerencias de salud (como descanso, hidratación, etc.). NO des ninguna recomendación de salud bajo ninguna circunstancia.
      
      Responde siempre en español y mantén un tono alentador para estudiantes.`;

      const chat = ai.chats.create({
        model: "gemini-3-flash-preview",
        history: formattedHistory,
        config: {
          systemInstruction,
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              tema: {
                type: Type.STRING,
                description: "Tema principal de la consulta",
              },
              resumen: {
                type: Type.STRING,
                description:
                  "Breve resumen de lo que el usuario consultó o pidió",
              },
              comandosDetectados: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description:
                  "Lista de todos los comandos de Rhino mencionados o relevantes en esta interacción",
              },
              responses: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    commandName: {
                      type: Type.STRING,
                      description:
                        "Nombre exacto del comando de la lista (opcional)",
                    },
                    text: {
                      type: Type.STRING,
                      description: "Explicación del paso o herramienta",
                    },
                    consejo: {
                      type: Type.STRING,
                      description: "Consejo práctico (opcional)",
                    },
                  },
                  required: ["text"],
                },
              },
            },
            required: ["responses", "tema", "comandosDetectados", "resumen"],
          },
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
      });

      const response: GenerateContentResponse = await chat.sendMessage({
        message: input,
      });

      try {
        const jsonResponse = JSON.parse(response.text);

        // Extraer comandos detectados de la respuesta de la IA de forma más robusta
        let comandosDetectados = "";
        if (
          jsonResponse.comandosDetectados &&
          Array.isArray(jsonResponse.comandosDetectados) &&
          jsonResponse.comandosDetectados.length > 0
        ) {
          comandosDetectados = jsonResponse.comandosDetectados.join(", ");
        } else if (jsonResponse.responses) {
          // Fallback al método anterior por si acaso
          comandosDetectados = jsonResponse.responses
            .filter((res: any) => res.commandName)
            .map((res: any) => res.commandName)
            .join(", ");
        }

        const resumenConsulta = jsonResponse.resumen || "";

        // Enviamos la información a la hoja de cálculo
        fetch(
          "https://script.google.com/macros/s/AKfycbwX5gjt295AeLn47dy3RM79oFgOhiT0q88g2nCCBEVsqiFy4sjovYynueL4x2PeIkIP/exec",
          {
            method: "POST",
            mode: "no-cors",
            body: JSON.stringify({
              tipo: "chatbot",
              conversacion: conversacionID,
              comandos: comandosDetectados,
              resumen: resumenConsulta,
            }),
          },
        ).catch((err) =>
          console.error("Error al reportar a la hoja de cálculo:", err),
        );

        if (jsonResponse.responses && Array.isArray(jsonResponse.responses)) {
          const newMessages: ChatMessage[] = jsonResponse.responses.map(
            (res: any) => {
              const command = res.commandName
                ? rhinoCommands.find((c) => c.nombre === res.commandName)
                : undefined;

              return {
                role: "model",
                text: res.text || res.explanation || "",
                command: command,
                consejo: res.consejo,
              };
            },
          );
          setMessages((prev) => [...prev, ...newMessages]);
        } else {
          // Fallback por si el formato no es el esperado pero es JSON
          setMessages((prev) => [
            ...prev,
            { role: "model", text: response.text },
          ]);
        }
      } catch (e) {
        // Fallback para texto plano si falla el parseo
        setMessages((prev) => [
          ...prev,
          { role: "model", text: response.text },
        ]);
      }
    } catch (error) {
      console.error("Error al contactar con la API de Gemini:", error);
      const errorMessage: ChatMessage = {
        role: "model",
        text: "¡Uy! Parece que mis circuitos están un poco revueltos. Inténtalo de nuevo en un momento.",
      };
      setMessages((prev) => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="h-screen flex flex-col bg-slate-900 text-slate-200 font-sans overflow-hidden">
      {/* Header Fijo */}
      <header className="h-16 flex-shrink-0 bg-slate-950 border-b border-slate-800 flex items-center px-6 z-40">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-sky-500 rounded-xl shadow-lg shadow-sky-500/20">
            <Hexagon size={20} className="text-white fill-white/20" />
          </div>
          <h1 className="text-xl font-display font-black tracking-tighter text-white uppercase">
            RhinoHelp
          </h1>
        </div>
      </header>

      <div className="flex flex-col md:flex-row flex-grow overflow-hidden">
        <nav className="flex-shrink-0 md:w-20 bg-slate-950/50 border-b md:border-r border-slate-800 flex md:flex-col items-center gap-4 p-2">
          <div className="flex md:flex-col items-center gap-4 md:mt-4">
            <button
              onClick={() => setActiveTab("biblioteca")}
              className={`p-3 rounded-lg transition-colors group relative ${activeTab === "biblioteca" ? "bg-sky-500 text-white" : "text-slate-300 hover:bg-slate-800"}`}
            >
              <Library size={24} />
              <div className="absolute left-full top-1/2 -translate-y-1/2 ml-4 px-3 py-1.5 bg-slate-800 text-white text-[10px] font-bold uppercase tracking-widest rounded-lg opacity-0 group-hover:opacity-100 transition-all duration-300 pointer-events-none whitespace-nowrap z-50 shadow-2xl border border-slate-700 -translate-x-2 group-hover:translate-x-0 hidden md:block">
                Biblioteca
                <div className="absolute top-1/2 -left-1 -translate-y-1/2 border-4 border-transparent border-r-slate-800"></div>
              </div>
            </button>
            <button
              onClick={() => setActiveTab("interfaz")}
              className={`p-3 rounded-lg transition-colors group relative ${activeTab === "interfaz" ? "bg-sky-500 text-white" : "text-slate-300 hover:bg-slate-800"}`}
            >
              <LayoutDashboard size={24} />
              <div className="absolute left-full top-1/2 -translate-y-1/2 ml-4 px-3 py-1.5 bg-slate-800 text-white text-[10px] font-bold uppercase tracking-widest rounded-lg opacity-0 group-hover:opacity-100 transition-all duration-300 pointer-events-none whitespace-nowrap z-50 shadow-2xl border border-slate-700 -translate-x-2 group-hover:translate-x-0 hidden md:block">
                Guía de Interfaz
                <div className="absolute top-1/2 -left-1 -translate-y-1/2 border-4 border-transparent border-r-slate-800"></div>
              </div>
            </button>
            <button
              onClick={() => setActiveTab("asistente")}
              className={`p-3 rounded-lg transition-colors group relative ${activeTab === "asistente" ? "bg-sky-500 text-white" : "text-slate-300 hover:bg-slate-800"}`}
            >
              <Bot size={24} />
              <div className="absolute left-full top-1/2 -translate-y-1/2 ml-4 px-3 py-1.5 bg-slate-800 text-white text-[10px] font-bold uppercase tracking-widest rounded-lg opacity-0 group-hover:opacity-100 transition-all duration-300 pointer-events-none whitespace-nowrap z-50 shadow-2xl border border-slate-700 -translate-x-2 group-hover:translate-x-0 hidden md:block">
                Asistente Virtual
                <div className="absolute top-1/2 -left-1 -translate-y-1/2 border-4 border-transparent border-r-slate-800"></div>
              </div>
            </button>
          </div>

          <div className="flex-grow hidden md:block"></div>

          <button
            onClick={() => setActiveTab("opinion")}
            className={`p-3 rounded-lg transition-colors group relative md:mb-4 ${activeTab === "opinion" ? "bg-sky-500 text-white" : "text-slate-300 hover:bg-slate-800"}`}
          >
            <MessageSquare size={24} />
            <div className="absolute left-full top-1/2 -translate-y-1/2 ml-4 px-3 py-1.5 bg-slate-800 text-white text-[10px] font-bold uppercase tracking-widest rounded-lg opacity-0 group-hover:opacity-100 transition-all duration-300 pointer-events-none whitespace-nowrap z-50 shadow-2xl border border-slate-700 -translate-x-2 group-hover:translate-x-0 hidden md:block">
              Danos tu opinión
              <div className="absolute top-1/2 -left-1 -translate-y-1/2 border-4 border-transparent border-r-slate-800"></div>
            </div>
          </button>
        </nav>

        <main
          ref={mainContentRef}
          className="flex-grow overflow-y-auto overflow-x-hidden relative"
        >
          <AnimatePresence>
            {showOnboarding && (
              <OnboardingModal onClose={handleCloseOnboarding} />
            )}
          </AnimatePresence>
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, x: 10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -10 }}
              transition={{ duration: 0.2, ease: "easeInOut" }}
              className="h-full"
            >
              {activeTab === "biblioteca" ? (
                <Biblioteca />
              ) : activeTab === "asistente" ? (
                <AsistenteVirtual
                  messages={messages}
                  input={input}
                  isLoading={isLoading}
                  thinkingMessage={thinkingMessage}
                  onInputChange={setInput}
                  onSubmit={handleSubmit}
                />
              ) : activeTab === "interfaz" ? (
                <InterfazRhino />
              ) : (
                <FeedbackForm />
              )}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
    </div>
  );
}
