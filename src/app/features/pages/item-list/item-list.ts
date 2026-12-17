import { Component, inject, signal } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { switchMap } from 'rxjs';
import { LoadState, withLoadState } from '../../../shared/load-state';
import { ItemCard } from '../../components/item-card/item-card';
import { Item, ItemType } from '../../models/item.model';
import { ItemService } from '../../services/item.service';

type TypeFilter = 'all' | ItemType;

@Component({
  imports: [ItemCard, RouterLink, MatButtonModule, MatButtonToggleModule, MatProgressSpinnerModule],
  selector: 'app-item-list',
  styleUrl: './item-list.scss',
  templateUrl: './item-list.html',
})
export class ItemList {
  private itemService = inject(ItemService);

  filter = signal<TypeFilter>('all');

  readonly initial: LoadState<Item[]> = { status: 'loading' };

  // Each time the filter changes, ask the API again. 'all' sends no type, so every item comes back.
  // switchMap cancels the old request if the user clicks another button before it finishes.
  state = toSignal(
    toObservable(this.filter).pipe(
      switchMap((f) => withLoadState(this.itemService.getItems(f === 'all' ? undefined : f))),
    ),
    { initialValue: this.initial },
  );
}
