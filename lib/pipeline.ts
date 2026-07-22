import { lex } from "../lexer/Lexer.js";
import { parse } from "../parser/Parser.js";
import { obfuscate } from "../obfuscator/Obfuscator.js";
import { encodeStrings } from "../obfuscator/StringEncoder.js";
import { scrambleControlFlow } from "../obfuscator/ControlFlowScrambler.js";
import { printChunk, printChunkOneLine } from "../obfuscator/Printer.js";
import { compile } from "../vm/Compiler.js";
import { regCompile } from "../vm/RegCompiler.js";
import { generateVM, type VMGenLevel } from "../vm/vm-gen.js";
import { generateRegVM } from "../vm/reg-vm-gen.js";

export type VMType = "none" | "stack" | "register";

export interface ObfuscateRequestOptions {
  noRename?: boolean;
  noPreserve?: boolean;
  encodeStrings?: boolean;
  scramble?: boolean;
  oneLine?: boolean;
  vmType?: VMType;
  vmLevel?: VMGenLevel;
}

export interface ObfuscateResult {
  output: string;
}

/**
 * Runs the full lex -> parse -> [encode/scramble] -> obfuscate -> [VM] pipeline.
 * Throws on lexer errors or any pipeline failure; callers are expected to
 * catch and translate into an HTTP response.
 */
export function runObfuscate(code: string, options: ObfuscateRequestOptions = {}): ObfuscateResult {
  const noRename = options.noRename === true;
  const noPreserve = options.noPreserve === true;
  const encodeStringsOpt = options.encodeStrings === true;
  const scrambleOpt = options.scramble === true;
  const oneLineOpt = options.oneLine === true;
  const vmType = options.vmType || "none";
  const vmLevel = options.vmLevel || "normal";

  const { tokens, errors: lexErrors } = lex(code);
  if (lexErrors.length > 0) {
    const err = new Error("Lexer error") as Error & { details?: unknown };
    err.details = lexErrors;
    throw err;
  }

  let ast = parse(tokens);

  if (encodeStringsOpt) {
    ast = encodeStrings(ast, { enabled: true });
  }

  if (scrambleOpt) {
    ast = scrambleControlFlow(ast, { enabled: true });
  }

  let output: string;

  if (vmType === "stack") {
    const obfuscated = obfuscate(ast, {
      renameLocals: !noRename,
      preserveGlobals: !noPreserve,
    });

    const chunk = compile(obfuscated);

    output = generateVM(chunk, {
      level: vmLevel,
      executorGlobals: vmLevel !== "debug",
    });
  } else if (vmType === "register") {
    const obfuscated = obfuscate(ast, {
      renameLocals: !noRename,
      preserveGlobals: !noPreserve,
    });

    const chunk = regCompile(obfuscated);

    const disableFeatures: string[] = [];
    if (vmLevel === "debug") disableFeatures.push("controlFlowFlattening");

    output = generateRegVM(chunk, {
      level: vmLevel as any,
      executorGlobals: vmLevel !== "debug",
      polymorphicSeed: Date.now(),
      disableFeatures: disableFeatures as any[],
    });
  } else {
    const obfuscated = obfuscate(ast, {
      renameLocals: !noRename,
      preserveGlobals: !noPreserve,
    });
    output = oneLineOpt ? printChunkOneLine(obfuscated) : printChunk(obfuscated);
  }

  return { output };
}
