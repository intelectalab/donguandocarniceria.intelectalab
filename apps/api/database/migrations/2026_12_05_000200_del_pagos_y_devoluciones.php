<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * DEL-23 Pagos por validar y DEL-24 Devoluciones del reparto (GestionCarnica 2.5).
 *  - sales_orders.pay_check_*: el pago a la cuenta de la empresa (transferencia, depósito, Yape o Plin) lo valida el
 *    vendedor del pedido (o supervisión, administración o gerencia) con el número de operación antes de que la ruta salga.
 *  - payments.validation_*: lo que el repartidor cobra en la entrega por esos medios queda por revisar; si no llegó, se
 *    revierte.
 *  - delivery_returns: lo que el cliente rechazó en la entrega (rechazo parcial). Vuelve con la ruta y, al recibirlo,
 *    entra al almacén y, si había comprobante, sale la nota de crédito. Con RLS y auditoría.
 */
return new class extends Migration
{
    public function up(): void
    {
        foreach ([
            'pay_check_status varchar(20)', 'pay_check_by uuid', 'pay_check_by_name varchar(120)', 'pay_check_at timestamptz', 'pay_check_reference varchar(40)',
            'pay_check_amount numeric(14,2)', 'pay_check_payment_id uuid', 'pay_check_reason varchar(255)', 'pay_check_note varchar(255)',
        ] as $c) {
            DB::statement("ALTER TABLE sales_orders ADD COLUMN IF NOT EXISTS {$c}");
        }
        DB::statement('ALTER TABLE sales_orders DROP CONSTRAINT IF EXISTS sales_orders_pay_check');
        DB::statement("ALTER TABLE sales_orders ADD CONSTRAINT sales_orders_pay_check CHECK (pay_check_status IS NULL OR pay_check_status IN ('VALIDATED','REJECTED'))");
        DB::statement("ALTER TABLE sales_orders ADD CONSTRAINT sales_orders_pay_check_motivo CHECK (pay_check_status IS DISTINCT FROM 'REJECTED' OR pay_check_reason IS NOT NULL)");

        foreach (['validation_status varchar(20)', 'validation_stage varchar(20)', 'validation_by uuid', 'validation_at timestamptz', 'validation_reason varchar(255)'] as $c) {
            DB::statement("ALTER TABLE payments ADD COLUMN IF NOT EXISTS {$c}");
        }
        DB::statement('ALTER TABLE payments DROP CONSTRAINT IF EXISTS payments_validation');
        DB::statement("ALTER TABLE payments ADD CONSTRAINT payments_validation CHECK (validation_status IS NULL OR validation_status IN ('PENDING','VALIDATED','REJECTED'))");
        DB::statement("CREATE INDEX IF NOT EXISTS payments_por_validar ON payments (validation_status) WHERE validation_status = 'PENDING'");

        DB::statement(\App\Modulos\Del\Services\Pagos::VALIDADOS_INICIALES);

        // El rechazo parcial queda en la línea de tiempo de la parada.
        DB::statement('ALTER TABLE delivery_events DROP CONSTRAINT IF EXISTS delivery_events_type_check');
        DB::statement(<<<'SQL'
            ALTER TABLE delivery_events ADD CONSTRAINT delivery_events_type_check CHECK (event_type IN (
              'DEPARTED','ARRIVED','COD_COLLECTED','DELIVERED','FAILED','INCIDENT','POSITION','RETURNED','CALL','WHATSAPP','TICKET',
              'EXPENSE','MESSAGE','SUPPORT_REQUEST','SUPPORT_ASSIGNED','HANDOFF','HANDOFF_CLOSED','BAGS_RETURNED','PARTIAL_REJECT'))
            SQL);

        Schema::create('delivery_returns', function (Blueprint $table) {
            $table->uuid('id')->default(DB::raw('gen_random_uuid()'))->primary();
            $table->uuid('tenant_id')->default(DB::raw('app_tenant_id()'));
            $table->string('number', 20);
            $table->uuid('route_id');
            $table->uuid('stop_id');
            $table->uuid('order_id');
            $table->uuid('customer_id')->nullable();
            $table->uuid('brand_id');
            $table->uuid('establishment_id')->nullable();
            $table->uuid('document_id')->nullable();
            $table->jsonb('lines');
            $table->decimal('amount', 14, 2);
            $table->string('comment', 500)->nullable();
            $table->string('status', 20)->default('IN_TRANSIT');
            $table->timestampTz('reported_at');
            $table->uuid('reported_by')->nullable();
            $table->timestampTz('received_at')->nullable();
            $table->uuid('received_by')->nullable();
            $table->uuid('warehouse_id')->nullable();
            $table->uuid('credit_note_id')->nullable();
            $table->string('receive_note', 255)->nullable();
            $table->timestampTz('created_at')->useCurrent();
            $table->timestampTz('updated_at')->nullable();
            $table->index('tenant_id');
            $table->unique(['tenant_id', 'stop_id']);
            $table->foreign('tenant_id')->references('id')->on('tenants')->restrictOnDelete();
            $table->foreign('route_id')->references('id')->on('delivery_routes')->restrictOnDelete();
            $table->foreign('order_id')->references('id')->on('sales_orders')->restrictOnDelete();
        });
        DB::statement("ALTER TABLE delivery_returns ADD CONSTRAINT delivery_returns_estado CHECK (status IN ('IN_TRANSIT','RECEIVED'))");
        DB::statement("ALTER TABLE delivery_returns ADD CONSTRAINT delivery_returns_monto CHECK (amount > 0)");
        DB::statement("ALTER TABLE delivery_returns ADD CONSTRAINT delivery_returns_recibida CHECK (status <> 'RECEIVED' OR (received_at IS NOT NULL AND warehouse_id IS NOT NULL))");
        DB::statement('REVOKE DELETE, TRUNCATE ON delivery_returns FROM aycha_app');
        DB::statement("SELECT enable_tenant_rls('delivery_returns')");
        DB::statement("SELECT audit.track('delivery_returns')");
    }

    public function down(): void
    {
        Schema::dropIfExists('delivery_returns');
        DB::statement('ALTER TABLE delivery_events DROP CONSTRAINT IF EXISTS delivery_events_type_check');
        DB::statement(<<<'SQL'
            ALTER TABLE delivery_events ADD CONSTRAINT delivery_events_type_check CHECK (event_type IN (
              'DEPARTED','ARRIVED','COD_COLLECTED','DELIVERED','FAILED','INCIDENT','POSITION','RETURNED','CALL','WHATSAPP','TICKET',
              'EXPENSE','MESSAGE','SUPPORT_REQUEST','SUPPORT_ASSIGNED','HANDOFF','HANDOFF_CLOSED','BAGS_RETURNED'))
            SQL);
        DB::statement('DROP INDEX IF EXISTS payments_por_validar');
        DB::statement('ALTER TABLE payments DROP CONSTRAINT IF EXISTS payments_validation');
        foreach (['validation_status', 'validation_stage', 'validation_by', 'validation_at', 'validation_reason'] as $c) {
            DB::statement("ALTER TABLE payments DROP COLUMN IF EXISTS {$c}");
        }
        DB::statement('ALTER TABLE sales_orders DROP CONSTRAINT IF EXISTS sales_orders_pay_check_motivo');
        DB::statement('ALTER TABLE sales_orders DROP CONSTRAINT IF EXISTS sales_orders_pay_check');
        foreach (['pay_check_status', 'pay_check_by', 'pay_check_by_name', 'pay_check_at', 'pay_check_reference', 'pay_check_amount', 'pay_check_payment_id', 'pay_check_reason', 'pay_check_note'] as $c) {
            DB::statement("ALTER TABLE sales_orders DROP COLUMN IF EXISTS {$c}");
        }
    }
};
