<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

/**
 * SUS-06 y SUS-07 (prototipo 2.5):
 *  - subscriptions.billing_doc_type / billing_doc_number / billing_name: a nombre de quién se emite el comprobante del
 *    SaaS (RUC para factura o DNI para boleta). Sin datos, se usa el RUC y la razón social de la empresa, como antes.
 *  - subscriptions.cancel_score: ¿qué tan probable es que vuelva? (1 a 5), en la encuesta de cancelación.
 */
return new class extends Migration
{
    public function up(): void
    {
        DB::statement('ALTER TABLE subscriptions ADD COLUMN IF NOT EXISTS billing_doc_type varchar(3)');
        DB::statement('ALTER TABLE subscriptions ADD COLUMN IF NOT EXISTS billing_doc_number varchar(11)');
        DB::statement('ALTER TABLE subscriptions ADD COLUMN IF NOT EXISTS billing_name varchar(200)');
        DB::statement('ALTER TABLE subscriptions ADD COLUMN IF NOT EXISTS cancel_score smallint');
        DB::statement("ALTER TABLE subscriptions ADD CONSTRAINT subscriptions_comprobante CHECK (
            (billing_doc_type IS NULL AND billing_doc_number IS NULL)
            OR (billing_doc_type = 'RUC' AND billing_doc_number ~ '^(10|15|17|20)[0-9]{9}$')
            OR (billing_doc_type = 'DNI' AND billing_doc_number ~ '^[0-9]{8}$'))");
        DB::statement('ALTER TABLE subscriptions ADD CONSTRAINT subscriptions_cancel_score CHECK (cancel_score IS NULL OR cancel_score BETWEEN 1 AND 5)');
    }

    public function down(): void
    {
        DB::statement('ALTER TABLE subscriptions DROP CONSTRAINT IF EXISTS subscriptions_cancel_score');
        DB::statement('ALTER TABLE subscriptions DROP CONSTRAINT IF EXISTS subscriptions_comprobante');
        foreach (['cancel_score', 'billing_name', 'billing_doc_number', 'billing_doc_type'] as $c) {
            DB::statement("ALTER TABLE subscriptions DROP COLUMN IF EXISTS {$c}");
        }
    }
};
