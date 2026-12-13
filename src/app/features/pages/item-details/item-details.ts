import { Component, inject, input, signal } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { DatePipe, TitleCasePipe } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar } from '@angular/material/snack-bar';
import { switchMap } from 'rxjs';
import { LoadState, withLoadState } from '../../../shared/load-state';
import { Item } from '../../models/item.model';
import { ItemService } from '../../services/item.service';
import { AuthCustomService } from '../../../core/auth/auth-custom.service';

@Component({
  imports: [RouterLink, DatePipe, TitleCasePipe, MatCardModule, MatButtonModule, MatProgressSpinnerModule],
  selector: 'app-item-details',
  styleUrl: './item-details.scss',
  templateUrl: './item-details.html',
})
export class ItemDetails {
  private itemService = inject(ItemService);
  private router = inject(Router);
  private snackBar = inject(MatSnackBar);
  private authService = inject(AuthCustomService);

  isAuthenticated = this.authService.isAuthenticated;

  readonly id = input.required<string>();

  readonly initial: LoadState<Item> = { status: 'loading' };

  state = toSignal(
    toObservable(this.id).pipe(switchMap((id) => withLoadState(this.itemService.getItemById(id)))),
    { initialValue: this.initial },
  );

  confirmingDelete = signal(false);
  deleting = signal(false);
  deleteError = signal<string | null>(null);

  // Only show Edit and Delete to the person who reported the item, or an admin.
  // Hiding buttons is only for UX - the API still checks this and sends 403.
  canChange(item: Item): boolean {
    const user = this.authService.currentUser();
    if (!user) return false;
    return user.role === 'admin' || item.owner === user._id;
  }

  deleteItem(item: Item): void {
    this.deleting.set(true);
    this.deleteError.set(null);

    this.itemService.deleteItem(item._id).subscribe({
      next: () => {
        this.snackBar.open(`${item.itemName} deleted`, 'Close', { duration: 5000 });
        this.router.navigate(['/items']);
      },
      error: (err: Error) => {
        this.deleteError.set(err.message);
        this.deleting.set(false);
        this.confirmingDelete.set(false);
      },
    });
  }
}
