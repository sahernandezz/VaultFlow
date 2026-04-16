package com.vaultflow.antivirus.service;

import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.io.*;
import java.net.Socket;
import java.nio.ByteBuffer;
import java.nio.ByteOrder;

/**
 * ClamAV client using the clamd INSTREAM protocol.
 *
 * Protocol:
 *   1. Send "zINSTREAM\0"
 *   2. Send chunks: [4-byte big-endian length][data]
 *   3. Send terminator: [4 zero bytes]
 *   4. Read response: "stream: OK\0" or "stream: <virus> FOUND\0"
 */
@Slf4j
@Service
public class ClamAVService {

    @Value("${clamav.host}")
    private String host;

    @Value("${clamav.port}")
    private int port;

    @Value("${clamav.timeout}")
    private int timeout;

    private static final int CHUNK_SIZE = 2048;

    /**
     * Scan an input stream with ClamAV.
     *
     * @return scan result string, e.g. "OK" or "Eicar-Signature FOUND"
     */
    public ScanResult scan(InputStream inputStream) {
        try (Socket socket = new Socket(host, port)) {
            socket.setSoTimeout(timeout);

            OutputStream out = socket.getOutputStream();
            InputStream in = socket.getInputStream();

            // Send INSTREAM command
            out.write("zINSTREAM\0".getBytes());
            out.flush();

            // Stream file in chunks
            byte[] buffer = new byte[CHUNK_SIZE];
            int bytesRead;
            while ((bytesRead = inputStream.read(buffer)) != -1) {
                byte[] sizeHeader = ByteBuffer.allocate(4)
                        .order(ByteOrder.BIG_ENDIAN)
                        .putInt(bytesRead)
                        .array();
                out.write(sizeHeader);
                out.write(buffer, 0, bytesRead);
            }

            // Send zero-length chunk to terminate
            out.write(new byte[]{0, 0, 0, 0});
            out.flush();

            // Read response
            byte[] response = in.readAllBytes();
            String result = new String(response).trim().replace("\0", "");

            log.info("ClamAV scan result: {}", result);

            if (result.contains("OK")) {
                return new ScanResult(true, "OK");
            } else {
                String virusName = result.replaceAll("stream: ", "")
                        .replaceAll(" FOUND", "").trim();
                return new ScanResult(false, virusName);
            }

        } catch (IOException e) {
            log.error("ClamAV scan failed", e);
            throw new RuntimeException("ClamAV scan failed: " + e.getMessage(), e);
        }
    }

    public record ScanResult(boolean clean, String detail) {}
}

