<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

/**
 * FAC · un comprobante o una guía ya enviados a SUNAT no vuelven a «sin enviar» (GC-10 #165): si se pudiera bajar
 * send_attempts o volver sunat_status a PENDING, el siguiente cambio pasaría la regla RN-FAC-03. Y una línea no se
 * saca de un comprobante enviado moviéndola a otro (GC-10 #166). La app no hace nada de esto: es la defensa en la base.
 */
return new class extends Migration
{
    public function up(): void
    {
        DB::unprepared(<<<'SQL'
            CREATE OR REPLACE FUNCTION fac_comprobante_inmutable() RETURNS trigger LANGUAGE plpgsql AS $$
            BEGIN
              IF TG_OP = 'DELETE' THEN
                RAISE EXCEPTION 'RN-FAC-03: un comprobante no se borra; se anula o se corrige con una nota';
              END IF;
              IF OLD.status = 'VOIDED' AND NEW.status <> 'VOIDED' THEN
                RAISE EXCEPTION 'RN-FAC-10: un comprobante anulado no se reactiva';
              END IF;
              IF (OLD.send_attempts > 0 OR OLD.sunat_status <> 'PENDING')
                 AND (NEW.send_attempts < OLD.send_attempts OR (NEW.sunat_status = 'PENDING' AND OLD.sunat_status <> 'PENDING')) THEN
                RAISE EXCEPTION 'RN-FAC-03: el comprobante % ya se envió a SUNAT: no vuelve a «sin enviar»', OLD.full_number;
              END IF;
              IF (OLD.send_attempts > 0 OR OLD.sunat_status <> 'PENDING') AND (
                   NEW.doc_type IS DISTINCT FROM OLD.doc_type OR NEW.series IS DISTINCT FROM OLD.series
                OR NEW.number IS DISTINCT FROM OLD.number OR NEW.full_number IS DISTINCT FROM OLD.full_number
                OR NEW.series_id IS DISTINCT FROM OLD.series_id OR NEW.issue_date IS DISTINCT FROM OLD.issue_date
                OR NEW.customer_id IS DISTINCT FROM OLD.customer_id OR NEW.customer_doc_type IS DISTINCT FROM OLD.customer_doc_type
                OR NEW.customer_doc_number IS DISTINCT FROM OLD.customer_doc_number OR NEW.customer_name IS DISTINCT FROM OLD.customer_name
                OR NEW.subtotal IS DISTINCT FROM OLD.subtotal OR NEW.igv IS DISTINCT FROM OLD.igv OR NEW.total IS DISTINCT FROM OLD.total
                OR NEW.brand_id IS DISTINCT FROM OLD.brand_id OR NEW.related_document_id IS DISTINCT FROM OLD.related_document_id) THEN
                RAISE EXCEPTION 'RN-FAC-03: el comprobante % ya se envió a SUNAT: no cambia; corrígelo con una nota de crédito o débito', OLD.full_number;
              END IF;
              RETURN NEW;
            END $$;

            CREATE OR REPLACE FUNCTION fac_lineas_inmutables() RETURNS trigger LANGUAGE plpgsql AS $$
            DECLARE d record; o record;
            BEGIN
              -- Al mover una línea a otro comprobante también se revisa el de origen (GC-10 #166).
              IF TG_OP = 'UPDATE' AND NEW.sales_document_id IS DISTINCT FROM OLD.sales_document_id THEN
                SELECT send_attempts, sunat_status, full_number INTO o FROM sales_documents WHERE id = OLD.sales_document_id;
                IF FOUND AND (o.send_attempts > 0 OR o.sunat_status <> 'PENDING') THEN
                  RAISE EXCEPTION 'RN-FAC-03: las líneas del comprobante % ya enviado no cambian', o.full_number;
                END IF;
              END IF;
              SELECT send_attempts, sunat_status, full_number INTO d FROM sales_documents
               WHERE id = CASE WHEN TG_OP = 'DELETE' THEN OLD.sales_document_id ELSE NEW.sales_document_id END;
              IF FOUND AND (d.send_attempts > 0 OR d.sunat_status <> 'PENDING') THEN
                IF TG_OP = 'UPDATE' AND NEW.qty IS NOT DISTINCT FROM OLD.qty AND NEW.unit_price IS NOT DISTINCT FROM OLD.unit_price
                   AND NEW.total IS NOT DISTINCT FROM OLD.total AND NEW.subtotal IS NOT DISTINCT FROM OLD.subtotal
                   AND NEW.igv IS NOT DISTINCT FROM OLD.igv AND NEW.description IS NOT DISTINCT FROM OLD.description
                   AND NEW.variant_id IS NOT DISTINCT FROM OLD.variant_id AND NEW.sales_document_id IS NOT DISTINCT FROM OLD.sales_document_id THEN
                  RETURN NEW;
                END IF;
                RAISE EXCEPTION 'RN-FAC-03: las líneas del comprobante % ya enviado no cambian', d.full_number;
              END IF;
              RETURN CASE WHEN TG_OP = 'DELETE' THEN OLD ELSE NEW END;
            END $$;

            CREATE OR REPLACE FUNCTION fac_guia_inmutable() RETURNS trigger LANGUAGE plpgsql AS $$
            BEGIN
              IF TG_OP = 'DELETE' THEN
                RAISE EXCEPTION 'RN-FAC-03: una guía no se borra; se anula';
              END IF;
              IF OLD.status = 'VOIDED' AND NEW.status <> 'VOIDED' THEN
                RAISE EXCEPTION 'RN-FAC-10: una guía anulada no se reactiva';
              END IF;
              IF (OLD.send_attempts > 0 OR OLD.sunat_status <> 'PENDING')
                 AND (NEW.send_attempts < OLD.send_attempts OR (NEW.sunat_status = 'PENDING' AND OLD.sunat_status <> 'PENDING')) THEN
                RAISE EXCEPTION 'RN-FAC-03: la guía % ya se envió a SUNAT: no vuelve a «sin enviar»', OLD.full_number;
              END IF;
              IF (OLD.send_attempts > 0 OR OLD.sunat_status <> 'PENDING') AND (
                   NEW.series IS DISTINCT FROM OLD.series OR NEW.number IS DISTINCT FROM OLD.number
                OR NEW.issue_date IS DISTINCT FROM OLD.issue_date OR NEW.transfer_reason_code IS DISTINCT FROM OLD.transfer_reason_code
                OR NEW.gross_weight_kg IS DISTINCT FROM OLD.gross_weight_kg OR NEW.packages IS DISTINCT FROM OLD.packages
                OR NEW.dest_address IS DISTINCT FROM OLD.dest_address OR NEW.origin_address IS DISTINCT FROM OLD.origin_address) THEN
                RAISE EXCEPTION 'RN-FAC-03: la guía % ya se envió a SUNAT: no cambia', OLD.full_number;
              END IF;
              RETURN NEW;
            END $$;
        SQL);
    }

    public function down(): void
    {
        DB::unprepared(<<<'SQL'
            CREATE OR REPLACE FUNCTION fac_comprobante_inmutable() RETURNS trigger LANGUAGE plpgsql AS $$
            BEGIN
              IF TG_OP = 'DELETE' THEN
                RAISE EXCEPTION 'RN-FAC-03: un comprobante no se borra; se anula o se corrige con una nota';
              END IF;
              IF OLD.status = 'VOIDED' AND NEW.status <> 'VOIDED' THEN
                RAISE EXCEPTION 'RN-FAC-10: un comprobante anulado no se reactiva';
              END IF;
              IF (OLD.send_attempts > 0 OR OLD.sunat_status <> 'PENDING') AND (
                   NEW.doc_type IS DISTINCT FROM OLD.doc_type OR NEW.series IS DISTINCT FROM OLD.series
                OR NEW.number IS DISTINCT FROM OLD.number OR NEW.full_number IS DISTINCT FROM OLD.full_number
                OR NEW.series_id IS DISTINCT FROM OLD.series_id OR NEW.issue_date IS DISTINCT FROM OLD.issue_date
                OR NEW.customer_id IS DISTINCT FROM OLD.customer_id OR NEW.customer_doc_type IS DISTINCT FROM OLD.customer_doc_type
                OR NEW.customer_doc_number IS DISTINCT FROM OLD.customer_doc_number OR NEW.customer_name IS DISTINCT FROM OLD.customer_name
                OR NEW.subtotal IS DISTINCT FROM OLD.subtotal OR NEW.igv IS DISTINCT FROM OLD.igv OR NEW.total IS DISTINCT FROM OLD.total
                OR NEW.brand_id IS DISTINCT FROM OLD.brand_id OR NEW.related_document_id IS DISTINCT FROM OLD.related_document_id) THEN
                RAISE EXCEPTION 'RN-FAC-03: el comprobante % ya se envió a SUNAT: no cambia; corrígelo con una nota de crédito o débito', OLD.full_number;
              END IF;
              RETURN NEW;
            END $$;

            CREATE OR REPLACE FUNCTION fac_lineas_inmutables() RETURNS trigger LANGUAGE plpgsql AS $$
            DECLARE d record;
            BEGIN
              SELECT send_attempts, sunat_status, full_number INTO d FROM sales_documents
               WHERE id = CASE WHEN TG_OP = 'DELETE' THEN OLD.sales_document_id ELSE NEW.sales_document_id END;
              IF FOUND AND (d.send_attempts > 0 OR d.sunat_status <> 'PENDING') THEN
                IF TG_OP = 'UPDATE' AND NEW.qty IS NOT DISTINCT FROM OLD.qty AND NEW.unit_price IS NOT DISTINCT FROM OLD.unit_price
                   AND NEW.total IS NOT DISTINCT FROM OLD.total AND NEW.subtotal IS NOT DISTINCT FROM OLD.subtotal
                   AND NEW.igv IS NOT DISTINCT FROM OLD.igv AND NEW.description IS NOT DISTINCT FROM OLD.description
                   AND NEW.variant_id IS NOT DISTINCT FROM OLD.variant_id AND NEW.sales_document_id IS NOT DISTINCT FROM OLD.sales_document_id THEN
                  RETURN NEW;
                END IF;
                RAISE EXCEPTION 'RN-FAC-03: las líneas del comprobante % ya enviado no cambian', d.full_number;
              END IF;
              RETURN CASE WHEN TG_OP = 'DELETE' THEN OLD ELSE NEW END;
            END $$;

            CREATE OR REPLACE FUNCTION fac_guia_inmutable() RETURNS trigger LANGUAGE plpgsql AS $$
            BEGIN
              IF TG_OP = 'DELETE' THEN
                RAISE EXCEPTION 'RN-FAC-03: una guía no se borra; se anula';
              END IF;
              IF OLD.status = 'VOIDED' AND NEW.status <> 'VOIDED' THEN
                RAISE EXCEPTION 'RN-FAC-10: una guía anulada no se reactiva';
              END IF;
              IF (OLD.send_attempts > 0 OR OLD.sunat_status <> 'PENDING') AND (
                   NEW.series IS DISTINCT FROM OLD.series OR NEW.number IS DISTINCT FROM OLD.number
                OR NEW.issue_date IS DISTINCT FROM OLD.issue_date OR NEW.transfer_reason_code IS DISTINCT FROM OLD.transfer_reason_code
                OR NEW.gross_weight_kg IS DISTINCT FROM OLD.gross_weight_kg OR NEW.packages IS DISTINCT FROM OLD.packages
                OR NEW.dest_address IS DISTINCT FROM OLD.dest_address OR NEW.origin_address IS DISTINCT FROM OLD.origin_address) THEN
                RAISE EXCEPTION 'RN-FAC-03: la guía % ya se envió a SUNAT: no cambia', OLD.full_number;
              END IF;
              RETURN NEW;
            END $$;
        SQL);
    }
};
