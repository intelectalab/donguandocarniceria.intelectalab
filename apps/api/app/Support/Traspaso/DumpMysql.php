<?php

namespace App\Support\Traspaso;

/**
 * Lee las filas de un respaldo de MySQL (mysqldump) sin cargarlo en una base: recorre las líneas
 * «INSERT INTO `tabla` VALUES (…),(…);» y devuelve cada fila como arreglo asociativo, con los nombres de
 * columna del «CREATE TABLE». Solo lee el archivo: no ejecuta nada de lo que trae.
 */
class DumpMysql
{
    /** @var array<string, list<string>> columnas de cada tabla */
    private array $columnas = [];

    /** @var array<string, array<string, true>> columnas TIMESTAMP de cada tabla (mysqldump las escribe en UTC) */
    private array $enUtc = [];

    /** El respaldo fija la zona en UTC (lo normal en mysqldump, opción --tz-utc). */
    private bool $utc = false;

    public function __construct(private string $archivo)
    {
        if (! is_file($archivo) || ! is_readable($archivo)) {
            throw new \InvalidArgumentException("No se puede leer el archivo {$archivo}.");
        }
        $this->leerColumnas();
    }

    public function tiene(string $tabla): bool
    {
        return isset($this->columnas[$tabla]);
    }

    /** @return \Generator<int, array<string, ?string>> */
    public function filas(string $tabla): \Generator
    {
        $cols = $this->columnas[$tabla] ?? throw new \InvalidArgumentException("El respaldo no trae la tabla {$tabla}.");
        $prefijo = "INSERT INTO `{$tabla}` VALUES ";
        $f = fopen($this->archivo, 'rb');
        try {
            while (($linea = fgets($f)) !== false) {
                if (! str_starts_with($linea, $prefijo)) {
                    continue;
                }
                foreach (self::tuplas(substr($linea, strlen($prefijo))) as $valores) {
                    if (count($valores) !== count($cols)) {
                        throw new \RuntimeException("Fila de {$tabla} con ".count($valores).' valores; se esperaban '.count($cols).'.');
                    }
                    $fila = array_combine($cols, $valores);
                    // Con «SET TIME_ZONE='+00:00'» las columnas TIMESTAMP vienen en UTC: se marca para no correrlas de hora.
                    foreach ($this->enUtc[$tabla] ?? [] as $col => $_) {
                        if ($fila[$col] !== null && ! str_starts_with($fila[$col], '0000')) {
                            if (! $this->utc) {
                                continue;
                            }
                            $fila[$col] .= '+00:00';
                        } elseif ($fila[$col] !== null) {
                            $fila[$col] = null;
                        }
                    }
                    yield $fila;
                }
            }
        } finally {
            fclose($f);
        }
    }

    private function leerColumnas(): void
    {
        $f = fopen($this->archivo, 'rb');
        $actual = null;
        while (($linea = fgets($f)) !== false) {
            if (str_contains($linea, "SET TIME_ZONE='+00:00'")) {
                $this->utc = true;
            }
            if (preg_match('/^CREATE TABLE `(\w+)`/', $linea, $m)) {
                $actual = $m[1];
                $this->columnas[$actual] = [];
            } elseif ($actual && preg_match('/^\s+`([^`]+)`\s+(\w+)/', $linea, $m)) {
                $this->columnas[$actual][] = $m[1];
                if (strtolower($m[2]) === 'timestamp') {
                    $this->enUtc[$actual][$m[1]] = true;
                }
            } elseif ($actual && str_starts_with($linea, ')')) {
                $actual = null;
            }
        }
        fclose($f);
    }

    /** Separa «(1,'a',NULL),(2,'b\'c',3.5);» en filas; NULL sin comillas es null. */
    private static function tuplas(string $s): \Generator
    {
        $n = strlen($s);
        $i = 0;
        while ($i < $n) {
            if ($s[$i] !== '(') {
                $i++;

                continue;
            }
            $i++;
            $fila = [];
            $val = '';
            $citado = false;
            $huboComillas = false;
            while ($i < $n) {
                $c = $s[$i];
                if ($citado) {
                    if ($c === '\\' && $i + 1 < $n) {
                        $sig = $s[$i + 1];
                        $val .= match ($sig) { 'n' => "\n", 'r' => "\r", 't' => "\t", '0' => "\0", 'Z' => "\x1a", default => $sig };
                        $i += 2;

                        continue;
                    }
                    if ($c === "'") {
                        $citado = false;
                    } else {
                        $val .= $c;
                    }
                } elseif ($c === "'") {
                    $citado = true;
                    $huboComillas = true;
                } elseif ($c === ',' || $c === ')') {
                    $fila[] = (! $huboComillas && trim($val) === 'NULL') ? null : ($huboComillas ? $val : trim($val));
                    $val = '';
                    $huboComillas = false;
                    if ($c === ')') {
                        $i++;
                        break;
                    }
                } else {
                    $val .= $c;
                }
                $i++;
            }
            yield $fila;
        }
    }
}
