package com.fintrack;

import io.quarkus.test.common.QuarkusTestResourceLifecycleManager;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.security.GeneralSecurityException;
import java.security.KeyPair;
import java.security.KeyPairGenerator;
import java.util.Base64;
import java.util.Map;

/**
 * Creates an ephemeral RSA key pair for JWT integration tests.
 */
public class JwtTestResource implements QuarkusTestResourceLifecycleManager {

    private Path directory;

    @Override
    public Map<String, String> start() {
        try {
            KeyPairGenerator generator = KeyPairGenerator.getInstance("RSA");
            generator.initialize(2048);
            KeyPair keyPair = generator.generateKeyPair();
            directory = Files.createTempDirectory("fintrack-jwt-test-");
            Path privateKey = directory.resolve("private.pem");
            Path publicKey = directory.resolve("public.pem");
            Files.writeString(
                    privateKey,
                    toPem("PRIVATE KEY", keyPair.getPrivate().getEncoded()),
                    StandardCharsets.US_ASCII);
            Files.writeString(
                    publicKey,
                    toPem("PUBLIC KEY", keyPair.getPublic().getEncoded()),
                    StandardCharsets.US_ASCII);
            return Map.of(
                    "mp.jwt.verify.publickey.location", publicKey.toUri().toString(),
                    "smallrye.jwt.sign.key.location", privateKey.toUri().toString(),
                    "mp.jwt.verify.issuer", "fintrack",
                    "smallrye.jwt.new-token.issuer", "fintrack");
        } catch (GeneralSecurityException | IOException exception) {
            throw new IllegalStateException("Could not create test JWT keys", exception);
        }
    }

    @Override
    public void stop() {
        if (directory == null) {
            return;
        }
        try {
            Files.deleteIfExists(directory.resolve("private.pem"));
            Files.deleteIfExists(directory.resolve("public.pem"));
            Files.deleteIfExists(directory);
        } catch (IOException exception) {
            throw new IllegalStateException("Could not remove test JWT keys", exception);
        }
    }

    private String toPem(String label, byte[] encoded) {
        String content = Base64.getMimeEncoder(64, new byte[] {'\n'})
                .encodeToString(encoded);
        return "-----BEGIN " + label + "-----\n"
                + content
                + "\n-----END " + label + "-----\n";
    }
}
