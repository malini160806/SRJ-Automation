import { IsEmail, IsNotEmpty, Matches, MaxLength, MinLength } from 'class-validator';

export class RegisterCandidateDto {
  @IsNotEmpty({ message: 'Full name is required' })
  @MaxLength(120)
  fullName!: string;

  @IsNotEmpty({ message: 'Registration number is required' })
  @MaxLength(60)
  registrationNumber!: string;

  @Matches(/^\+?[0-9]{7,15}$/, {
    message: 'Mobile number must be a valid phone number (7-15 digits, optional +)',
  })
  mobileNumber!: string;

  @IsEmail({}, { message: 'Email must be a valid email address' })
  email!: string;

  @IsNotEmpty({ message: 'Department is required' })
  @MinLength(2)
  @MaxLength(80)
  department!: string;
}
