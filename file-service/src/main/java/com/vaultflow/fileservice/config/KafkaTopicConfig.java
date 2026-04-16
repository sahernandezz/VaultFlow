package com.vaultflow.fileservice.config;

import org.apache.kafka.clients.admin.NewTopic;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.kafka.config.TopicBuilder;

@Configuration
public class KafkaTopicConfig {

    public static final String FILE_UPLOADED = "file.uploaded";
    public static final String FILE_CLEAN    = "file.clean";
    public static final String FILE_INFECTED = "file.infected";

    @Bean
    public NewTopic fileUploadedTopic() {
        return TopicBuilder.name(FILE_UPLOADED).partitions(3).replicas(1).build();
    }

    @Bean
    public NewTopic fileCleanTopic() {
        return TopicBuilder.name(FILE_CLEAN).partitions(3).replicas(1).build();
    }

    @Bean
    public NewTopic fileInfectedTopic() {
        return TopicBuilder.name(FILE_INFECTED).partitions(3).replicas(1).build();
    }
}

