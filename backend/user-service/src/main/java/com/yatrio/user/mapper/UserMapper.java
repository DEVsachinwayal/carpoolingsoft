package com.yatrio.user.mapper;

import com.yatrio.user.dto.UserDtos.DocumentResponse;
import com.yatrio.user.dto.UserDtos.UserResponse;
import com.yatrio.user.entity.User;
import com.yatrio.user.entity.UserDocument;

public final class UserMapper {

    private UserMapper() {}

    public static UserResponse toResponse(User u) {
        return new UserResponse(
            u.getId(), u.getName(), u.getEmail(), u.getPhone(), u.getRole(),
            u.getGender(), u.getBio(), u.getCity(), u.getCountryCode(),
            u.getAvatar(), u.isVerified(), u.getRating(), u.getTrips(),
            u.getCreatedAt()
        );
    }

    public static DocumentResponse toDocumentResponse(UserDocument d, String userName) {
        return new DocumentResponse(
            d.getId(), d.getUserId(), userName, d.getType(),
            d.getDocumentNumber(), d.getStatus(), d.getExpiresAt(), d.getReason(), d.getUpdatedAt()
        );
    }
}
