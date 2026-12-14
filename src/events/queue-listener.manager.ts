import logger from '../shared/utils/logger.util';
import { rabbitMQService } from '../pkg/rabbitmq';
import { SmtpMailPublisher } from './publisher/smtp-mail.publisher';
import { SmtpMailSubscriber } from './subscriber/smtp-mail.subscriber';
import { UploadFilePublisher } from './publisher/upload-file.publisher';
import { UploadFileSubscriber } from './subscriber/upload-file.subscriber';

// Queue Contract
interface In_QueueSubscriber {
    name: string;
    listen(): Promise<void>;
}

interface In_QueuePublisherTopology {
    name: string;
    setupTopology(): Promise<void>;
}

const QUEUE_PUBLISHERS: In_QueuePublisherTopology[] = [
    // Add your queue publisher topology classes here
    SmtpMailPublisher,
    UploadFilePublisher,
];

const QUEUE_SUBSCRIBERS: In_QueueSubscriber[] = [
    // Add your queue subscriber classes here
    SmtpMailSubscriber,
    UploadFileSubscriber,
];

export class QueueListenerManager {
    private static isRunning = false;
    private static LOG_TITLE = 'Queue Listener Manager';
    private static readonly MAX_CONNECTION_ATTEMPTS = 5;
    private static readonly CONNECTION_RETRY_DELAY_MS = 2000;

    // Open RabbitMQ Connection
    public static async startAll(): Promise<void> {
        if (QUEUE_SUBSCRIBERS.length === 0) {
            logger.info(`[${this.LOG_TITLE}] Tidak ada subscriber terdaftar, dilewati.`);
            return;
        }

        let connected = false;
        for (let attempt = 1; attempt <= this.MAX_CONNECTION_ATTEMPTS; attempt++) {
            try {
                await rabbitMQService.connect();
                connected = true;
                break;
            } catch (error: any) {
                if (attempt === this.MAX_CONNECTION_ATTEMPTS) {
                    logger.error(
                        `[${this.LOG_TITLE}] Gagal terhubung ke RabbitMQ setelah ${attempt} percobaan: ${error.message}`,
                        { stack: error.stack },
                    );
                    return;
                }

                logger.warn(
                    `[${this.LOG_TITLE}] Percobaan koneksi RabbitMQ ${attempt}/${this.MAX_CONNECTION_ATTEMPTS} gagal; mencoba lagi dalam ${this.CONNECTION_RETRY_DELAY_MS / 1000} detik.`,
                );
                await new Promise((resolve) => setTimeout(resolve, this.CONNECTION_RETRY_DELAY_MS));
            }
        }

        if (connected) {
            logger.info(`[${this.LOG_TITLE}] Koneksi RabbitMQ berhasil dibuat.`);
        }

        try {
            for (const publisher of QUEUE_PUBLISHERS) {
                await publisher.setupTopology();
            }
            logger.info(
                `[${this.LOG_TITLE}] Topology ${QUEUE_PUBLISHERS.length} publisher berhasil disiapkan: ${QUEUE_PUBLISHERS.map((p) => p.name).join(', ')}`,
            );
        } catch (error: any) {
            logger.error(`[${this.LOG_TITLE}] Gagal setup topology publisher: ${error.message}`, {
                stack: error.stack,
            });
            return;
        }

        this.isRunning = true;

        QUEUE_SUBSCRIBERS.forEach((subscriber) => {
            Promise.resolve(subscriber.listen()).catch((error: any) => {
                logger.error(
                    `[${this.LOG_TITLE}] Subscriber "${subscriber.name}" gagal berjalan: ${error.message}`,
                    { stack: error.stack },
                );
            });
        });

        logger.info(
            `[${this.LOG_TITLE}] ${QUEUE_SUBSCRIBERS.length} queue subscriber berhasil diaktifkan di background: ${QUEUE_SUBSCRIBERS.map((s) => s.name).join(', ')}`,
        );
    }

    // Close RabbitMQ Connection
    public static async stopAll(): Promise<void> {
        if (!this.isRunning) return;

        try {
            await rabbitMQService?.disconnect();
            logger.info(`[${this.LOG_TITLE}] Koneksi RabbitMQ berhasil ditutup.`);
        } catch (error: any) {
            logger.error(`[${this.LOG_TITLE}] Gagal menutup koneksi RabbitMQ: ${error.message}`, {
                stack: error.stack,
            });
        } finally {
            this.isRunning = false;
        }
    }
}
